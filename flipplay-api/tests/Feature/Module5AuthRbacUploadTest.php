<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class Module5AuthRbacUploadTest extends TestCase
{
    use RefreshDatabase;

    private const PNG_1X1_BASE64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_register_creates_user_with_default_user_role_even_if_role_is_injected(): void
    {
        $response = $this->postJson('/api/auth/register', [
            'name' => 'Praktikan Baru',
            'email' => 'praktikan@flipplay.com',
            'password' => 'rahasia123',
            'role' => 'creator',
        ]);

        $response->assertCreated()
            ->assertJsonPath('message', 'User registered successfully')
            ->assertJsonPath('user.email', 'praktikan@flipplay.com')
            ->assertJsonPath('user.role', 'user');

        $this->assertDatabaseHas('users', [
            'email' => 'praktikan@flipplay.com',
            'role' => 'user',
        ]);
    }

    public function test_register_validation_returns_422_json(): void
    {
        $this->postJson('/api/auth/register', [
            'name' => '',
            'email' => 'not-an-email',
            'password' => '123',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'email', 'password']);
    }

    public function test_jwt_login_me_and_logout_invalidate_token(): void
    {
        $this->get('/api/auth/me')
            ->assertStatus(401)
            ->assertJsonPath('message', 'Unauthenticated.');

        $this->postJson('/api/auth/login', [
            'email' => 'farrelmaulana.anshari@gmail.com',
            'password' => 'salah-banget',
        ])->assertStatus(401)
            ->assertJsonPath('message', 'Invalid email or password');

        $login = $this->postJson('/api/auth/login', [
            'email' => 'farrelmaulana.anshari@gmail.com',
            'password' => 'password123',
        ])->assertOk()
            ->assertJsonStructure([
                'message',
                'user' => ['id', 'name', 'email', 'tier', 'role'],
                'token',
                'token_type',
                'expires_in',
            ]);

        $token = $login->json('token');

        $this->withToken($token)->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user.email', 'farrelmaulana.anshari@gmail.com')
            ->assertJsonPath('user.role', 'user');

        $this->withToken($token)->postJson('/api/auth/logout')
            ->assertOk()
            ->assertJsonPath('message', 'Successfully logged out');

        $this->withToken($token)->getJson('/api/auth/me')
            ->assertStatus(401);
    }

    public function test_rbac_blocks_user_role_from_creator_studio_and_media_writes(): void
    {
        $login = $this->postJson('/api/auth/login', [
            'email' => 'farrelmaulana.anshari@gmail.com',
            'password' => 'password123',
        ])->assertOk();

        $userToken = $login->json('token');

        $this->withToken($userToken)->getJson('/api/creator-studio/media')
            ->assertStatus(403);

        $this->withToken($userToken)->postJson('/api/creator-studio/media', [
            'code' => 'ANM-776',
            'title' => 'Ilegal Media Studio',
            'type' => 'anime',
            'genre' => 'Aksi',
            'rating' => 8.0,
            'synopsis' => 'Harusnya ditolak',
            'total_episodes' => 12,
            'studio' => 'MAPPA',
        ])->assertStatus(403);

        $this->withToken($userToken)->postJson('/api/media', [
            'code' => 'ANM-777',
            'title' => 'Unauthorized Anime',
            'type' => 'anime',
            'genre' => 'Aksi',
            'rating' => 8.0,
            'synopsis' => 'Test',
            'total_episodes' => 12,
            'studio' => 'MAPPA',
        ])->assertStatus(403);
    }

    public function test_creator_studio_unified_media_crud_and_file_upload_on_public_disk(): void
    {
        Storage::fake('public');

        $creator = User::where('email', 'creator@flipplay.com')->firstOrFail();
        $this->assertSame('creator', $creator->role);

        $login = $this->postJson('/api/auth/login', [
            'email' => 'creator@flipplay.com',
            'password' => 'creator123',
        ])->assertOk();

        $creatorToken = $login->json('token');

        // Validasi tipe file harus menolak PDF
        $badFile = UploadedFile::fake()->create('malicious.pdf', 100, 'application/pdf');
        $this->withToken($creatorToken)->post('/api/creator-studio/media', [
            'code' => 'ANM-900',
            'title' => 'Media File Salah',
            'type' => 'anime',
            'genre' => 'Aksi',
            'rating' => 8.0,
            'synopsis' => 'Bukan gambar',
            'total_episodes' => 12,
            'studio' => 'MAPPA',
            'thumbnail' => $badFile,
        ], ['Accept' => 'application/json'])->assertStatus(422)
            ->assertJsonValidationErrors(['thumbnail']);

        // Create Anime + thumbnail PNG via form-data (termasuk boolean sebagai string 'true')
        $pngBytes = base64_decode(self::PNG_1X1_BASE64);
        $thumbnail1 = UploadedFile::fake()->createWithContent('cover1.png', $pngBytes);

        $createResponse = $this->withToken($creatorToken)->post('/api/creator-studio/media', [
            'code' => 'ANM-005',
            'title' => 'DanDaDan',
            'type' => 'anime',
            'genre' => 'Aksi, Komedi, Supranatural',
            'rating' => 8.85,
            'synopsis' => 'Petualangan Okarun dan Momo menghadapi roh dan alien.',
            'is_available' => 'true',
            'total_episodes' => 12,
            'studio' => 'Science SARU',
            'resolution' => '1080p Full HD',
            'has_sub_indo' => 'true',
            'thumbnail' => $thumbnail1,
        ], ['Accept' => 'application/json']);

        $createResponse->assertCreated()
            ->assertJsonPath('data.code', 'ANM-005')
            ->assertJsonPath('data.title', 'DanDaDan')
            ->assertJsonPath('data.is_available', true)
            ->assertJsonPath('data.has_sub_indo', true);

        $mediaId = $createResponse->json('data.id');
        $filePath1 = $createResponse->json('data.file_path');
        $fileUrl1 = $createResponse->json('data.file_url');

        $this->assertNotNull($filePath1);
        $this->assertStringContainsString('/storage/' . $filePath1, $fileUrl1);
        Storage::disk('public')->assertExists($filePath1);

        // Media baru langsung muncul di katalog publik beserta file_path & file_url
        $this->getJson("/api/media/{$mediaId}")
            ->assertOk()
            ->assertJsonPath('data.code', 'ANM-005')
            ->assertJsonPath('data.file_path', $filePath1)
            ->assertJsonPath('data.file_url', $fileUrl1);

        // Index & Show di Creator Studio
        $this->withToken($creatorToken)->getJson('/api/creator-studio/media?per_page=20')
            ->assertOk()
            ->assertJsonCount(13, 'data');

        $this->withToken($creatorToken)->getJson("/api/creator-studio/media/{$mediaId}")
            ->assertOk()
            ->assertJsonPath('data.id', $mediaId);

        // Update dengan thumbnail baru (POST + _method=PATCH seperti Postman form-data)
        $thumbnail2 = UploadedFile::fake()->createWithContent('cover2.png', $pngBytes);
        $updateResponse = $this->withToken($creatorToken)->post("/api/creator-studio/media/{$mediaId}", [
            '_method' => 'PATCH',
            'title' => 'DanDaDan Season 1',
            'rating' => 9.10,
            'thumbnail' => $thumbnail2,
        ], ['Accept' => 'application/json']);

        $updateResponse->assertOk()
            ->assertJsonPath('data.title', 'DanDaDan Season 1')
            ->assertJsonPath('data.rating', 9.1);

        $filePath2 = $updateResponse->json('data.file_path');
        $this->assertNotSame($filePath1, $filePath2);
        Storage::disk('public')->assertMissing($filePath1);
        Storage::disk('public')->assertExists($filePath2);

        // Delete media juga menghapus file thumbnail di storage
        $this->withToken($creatorToken)->deleteJson("/api/creator-studio/media/{$mediaId}")
            ->assertOk();

        Storage::disk('public')->assertMissing($filePath2);
        $this->getJson("/api/media/{$mediaId}")
            ->assertNotFound();
    }
}
