<?php

namespace Tests\Feature;

use App\Models\Media;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class Module6EndpointAuditTest extends TestCase
{
    use RefreshDatabase;

    private const PNG_1X1_BASE64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    private function loginAndGetToken(string $email, string $password): string
    {
        $response = $this->postJson('/api/auth/login', [
            'email' => $email,
            'password' => $password,
        ])->assertOk();

        return $response->json('token');
    }

    public function test_cors_headers_allow_local_frontend_origins_and_preflight(): void
    {
        // Live Server origin (127.0.0.1:5500)
        $this->withHeaders([
            'Origin' => 'http://127.0.0.1:5500',
            'Access-Control-Request-Method' => 'POST',
            'Access-Control-Request-Headers' => 'Authorization, Content-Type',
        ])->options('/api/creator-studio/media')
            ->assertNoContent()
            ->assertHeader('Access-Control-Allow-Origin', 'http://127.0.0.1:5500');

        $this->withHeaders([
            'Origin' => 'http://127.0.0.1:5500',
        ])->getJson('/api/media')
            ->assertOk()
            ->assertHeader('Access-Control-Allow-Origin', 'http://127.0.0.1:5500');

        // Vite origin (localhost:5173)
        $this->withHeaders([
            'Origin' => 'http://localhost:5173',
        ])->getJson('/api/media')
            ->assertOk()
            ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:5173');

        // Untrusted origin must not receive Access-Control-Allow-Origin
        $untrusted = $this->withHeaders([
            'Origin' => 'http://evil.example',
        ])->getJson('/api/media')->assertOk();

        $this->assertNull($untrusted->headers->get('Access-Control-Allow-Origin'));
    }

    public function test_public_media_pagination_and_combined_filters(): void
    {
        $this->getJson('/api/media?page=1&per_page=8')
            ->assertOk()
            ->assertJsonCount(8, 'data')
            ->assertJsonPath('meta.current_page', 1)
            ->assertJsonPath('meta.last_page', 2)
            ->assertJsonPath('meta.total', 12);

        $this->getJson('/api/media?page=2&per_page=8')
            ->assertOk()
            ->assertJsonCount(4, 'data')
            ->assertJsonPath('meta.current_page', 2)
            ->assertJsonPath('meta.last_page', 2);

        $highRated = $this->getJson('/api/media?min_rating=9.0&per_page=20')
            ->assertOk();

        $ratings = collect($highRated->json('data'))->pluck('rating');
        $this->assertNotEmpty($ratings);
        $this->assertTrue($ratings->every(fn ($r) => (float) $r >= 9.0));

        $this->getJson('/api/media?type=anime&min_rating=8.5&search=Frieren')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.code', 'ANM-002');
    }

    public function test_malformed_or_forged_jwt_returns_401_json_on_protected_routes(): void
    {
        $user = User::where('email', 'farrelmaulana.anshari@gmail.com')->firstOrFail();

        $this->withToken('forged.invalid.token')
            ->get('/api/auth/me')
            ->assertStatus(401)
            ->assertJsonStructure(['message']);

        $this->withToken('forged.invalid.token')
            ->get('/api/creator-studio/media')
            ->assertStatus(401)
            ->assertJsonStructure(['message']);

        $this->withToken('forged.invalid.token')
            ->get("/api/users/{$user->id}/collection")
            ->assertStatus(401)
            ->assertJsonStructure(['message']);
    }

    public function test_logged_out_creator_token_is_blacklisted_across_all_protected_endpoints(): void
    {
        $creator = User::where('email', 'creator@flipplay.com')->firstOrFail();
        $token = $this->loginAndGetToken('creator@flipplay.com', 'creator123');

        $this->withToken($token)->postJson('/api/auth/logout')
            ->assertOk()
            ->assertJsonPath('message', 'Successfully logged out');

        $this->withToken($token)->getJson('/api/auth/me')->assertStatus(401);
        $this->withToken($token)->postJson('/api/auth/logout')->assertStatus(401);
        $this->withToken($token)->getJson('/api/creator-studio/media')->assertStatus(401);
        $this->withToken($token)->getJson("/api/users/{$creator->id}/collection")->assertStatus(401);
    }

    public function test_user_role_is_blocked_with_403_across_all_creator_and_media_write_endpoints(): void
    {
        $media = Media::firstOrFail();
        $userToken = $this->loginAndGetToken('farrelmaulana.anshari@gmail.com', 'password123');

        $this->withToken($userToken)->getJson('/api/creator-studio/media')->assertStatus(403);
        $this->withToken($userToken)->postJson('/api/creator-studio/media', [])->assertStatus(403);
        $this->withToken($userToken)->getJson("/api/creator-studio/media/{$media->id}")->assertStatus(403);
        $this->withToken($userToken)->patchJson("/api/creator-studio/media/{$media->id}", ['title' => 'Nope'])->assertStatus(403);
        $this->withToken($userToken)->putJson("/api/creator-studio/media/{$media->id}", ['title' => 'Nope'])->assertStatus(403);
        $this->withToken($userToken)->deleteJson("/api/creator-studio/media/{$media->id}")->assertStatus(403);

        $this->withToken($userToken)->postJson('/api/media', [])->assertStatus(403);
        $this->withToken($userToken)->patchJson("/api/media/{$media->id}", ['title' => 'Nope'])->assertStatus(403);
        $this->withToken($userToken)->putJson("/api/media/{$media->id}", ['title' => 'Nope'])->assertStatus(403);
        $this->withToken($userToken)->deleteJson("/api/media/{$media->id}")->assertStatus(403);
    }

    public function test_user_collection_idor_blocks_other_users_but_allows_owner(): void
    {
        $userA = User::where('email', 'farrelmaulana.anshari@gmail.com')->firstOrFail();
        $frieren = Media::where('code', 'ANM-002')->firstOrFail();
        $soloLeveling = Media::where('code', 'ANM-003')->firstOrFail();

        $registerB = $this->postJson('/api/auth/register', [
            'name' => 'User Kedua',
            'email' => 'userb@flipplay.com',
            'password' => 'password123',
        ])->assertCreated();

        $userBId = $registerB->json('user.id');
        $userBToken = $this->loginAndGetToken('userb@flipplay.com', 'password123');

        // User B ditolak mengakses/memodifikasi koleksi User A
        $this->withToken($userBToken)->getJson("/api/users/{$userA->id}/collection")->assertStatus(403);
        $this->withToken($userBToken)->postJson("/api/users/{$userA->id}/collection", [
            'media_id' => $soloLeveling->id,
            'progress' => 2,
        ])->assertStatus(403);
        $this->withToken($userBToken)->patchJson("/api/users/{$userA->id}/collection/{$frieren->id}", [
            'progress' => 99,
        ])->assertStatus(403);
        $this->withToken($userBToken)->deleteJson("/api/users/{$userA->id}/collection/{$frieren->id}")->assertStatus(403);

        // User B tetap bebas mengelola koleksinya sendiri
        $this->withToken($userBToken)->getJson("/api/users/{$userBId}/collection")->assertOk();
        $this->withToken($userBToken)->postJson("/api/users/{$userBId}/collection", [
            'media_id' => $soloLeveling->id,
            'progress' => 3,
        ])->assertCreated();
        $this->withToken($userBToken)->patchJson("/api/users/{$userBId}/collection/{$soloLeveling->id}", [
            'progress' => 7,
        ])->assertOk()->assertJsonPath('data.progress', 7);
        $this->withToken($userBToken)->deleteJson("/api/users/{$userBId}/collection/{$soloLeveling->id}")->assertOk();
    }

    public function test_creator_can_read_user_collection_but_cannot_modify_it(): void
    {
        $userA = User::where('email', 'farrelmaulana.anshari@gmail.com')->firstOrFail();
        $frieren = Media::where('code', 'ANM-002')->firstOrFail();
        $soloLeveling = Media::where('code', 'ANM-003')->firstOrFail();

        $creatorToken = $this->loginAndGetToken('creator@flipplay.com', 'creator123');

        $this->withToken($creatorToken)->getJson("/api/users/{$userA->id}/collection")
            ->assertOk()
            ->assertJsonPath('data.email', 'farrelmaulana.anshari@gmail.com');

        $this->withToken($creatorToken)->postJson("/api/users/{$userA->id}/collection", [
            'media_id' => $soloLeveling->id,
            'progress' => 1,
        ])->assertStatus(403);

        $this->withToken($creatorToken)->patchJson("/api/users/{$userA->id}/collection/{$frieren->id}", [
            'progress' => 99,
        ])->assertStatus(403);

        $this->withToken($creatorToken)->deleteJson("/api/users/{$userA->id}/collection/{$frieren->id}")
            ->assertStatus(403);
    }

    public function test_updating_media_without_new_thumbnail_preserves_existing_file(): void
    {
        Storage::fake('public');

        $creatorToken = $this->loginAndGetToken('creator@flipplay.com', 'creator123');
        $pngBytes = base64_decode(self::PNG_1X1_BASE64);
        $thumbnail = UploadedFile::fake()->createWithContent('original.png', $pngBytes);

        $create = $this->withToken($creatorToken)->post('/api/creator-studio/media', [
            'code' => 'ANM-808',
            'title' => 'Media Awal',
            'type' => 'anime',
            'genre' => 'Fantasi',
            'rating' => 8.4,
            'synopsis' => 'Sinopsis awal.',
            'is_available' => 'true',
            'total_episodes' => 12,
            'studio' => 'A-1 Pictures',
            'thumbnail' => $thumbnail,
        ], ['Accept' => 'application/json'])->assertCreated();

        $mediaId = $create->json('data.id');
        $originalPath = $create->json('data.file_path');
        $originalUrl = $create->json('data.file_url');

        $this->assertNotNull($originalPath);
        Storage::disk('public')->assertExists($originalPath);

        $update = $this->withToken($creatorToken)->post("/api/creator-studio/media/{$mediaId}", [
            '_method' => 'PATCH',
            'title' => 'Media Setelah Edit Tanpa File',
        ], ['Accept' => 'application/json'])->assertOk();

        $update->assertJsonPath('data.title', 'Media Setelah Edit Tanpa File')
            ->assertJsonPath('data.file_path', $originalPath)
            ->assertJsonPath('data.file_url', $originalUrl);

        Storage::disk('public')->assertExists($originalPath);
    }

    public function test_validation_and_not_found_edge_cases(): void
    {
        $creatorToken = $this->loginAndGetToken('creator@flipplay.com', 'creator123');
        $existingMedia = Media::firstOrFail();

        $this->withToken($creatorToken)->patchJson('/api/creator-studio/media/99999', [
            'title' => 'Tidak Ada',
        ])->assertNotFound();

        $this->withToken($creatorToken)->deleteJson('/api/creator-studio/media/99999')
            ->assertNotFound();

        $this->withToken($creatorToken)->postJson('/api/creator-studio/media', [
            'code' => $existingMedia->code,
            'title' => 'Judul Uji Validasi',
            'type' => 'novel',
            'genre' => 'Misteri',
            'rating' => 15,
            'synopsis' => 'Rating melebihi batas dan tipe tidak valid.',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['code', 'type', 'rating']);
    }

    public function test_collection_progress_validation_rejects_zero(): void
    {
        $user = User::where('email', 'farrelmaulana.anshari@gmail.com')->firstOrFail();
        $frieren = Media::where('code', 'ANM-002')->firstOrFail();
        $userToken = $this->loginAndGetToken('farrelmaulana.anshari@gmail.com', 'password123');

        $this->withToken($userToken)->patchJson("/api/users/{$user->id}/collection/{$frieren->id}", [
            'progress' => 0,
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['progress']);
    }
}
