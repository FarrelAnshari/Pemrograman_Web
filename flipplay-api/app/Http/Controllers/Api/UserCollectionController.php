<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\AddToCollectionRequest;
use App\Http\Requests\UpdateProgressRequest;
use App\Http\Resources\MediaResource;
use App\Http\Resources\UserResource;
use App\Models\Media;
use App\Models\User;
use Illuminate\Http\JsonResponse;

class UserCollectionController extends Controller
{
    private function authorizeCollectionAccess(User $targetUser, bool $allowCreatorRead = false): ?JsonResponse
    {
        $actor = auth('api')->user();

        if (! $actor) {
            return response()->json([
                'message' => 'Unauthenticated.',
            ], 401);
        }

        if ((int) $actor->id === (int) $targetUser->id) {
            return null;
        }

        if ($allowCreatorRead && $actor->role === 'creator') {
            return null;
        }

        return response()->json([
            'message' => 'Forbidden. Anda hanya dapat mengakses atau mengelola koleksi milik akun Anda sendiri.',
        ], 403);
    }

    public function index(User $user): JsonResponse|UserResource
    {
        if ($denied = $this->authorizeCollectionAccess($user, true)) {
            return $denied;
        }

        $user->load('media');

        return new UserResource($user);
    }

    public function store(AddToCollectionRequest $request, User $user): JsonResponse
    {
        if ($denied = $this->authorizeCollectionAccess($user, false)) {
            return $denied;
        }

        $validated = $request->validated();
        $mediaId = (int) $validated['media_id'];

        if ($user->media()->where('media_id', $mediaId)->exists()) {
            return response()->json([
                'message' => 'Media sudah ada di koleksi pengguna.',
            ], 409);
        }

        $user->media()->attach($mediaId, [
            'progress' => $validated['progress'] ?? 1,
        ]);

        $user->load('media');

        return (new UserResource($user))
            ->additional(['message' => 'Media berhasil ditambahkan ke koleksi pengguna.'])
            ->response()
            ->setStatusCode(201);
    }

    public function update(UpdateProgressRequest $request, User $user, Media $media): JsonResponse|MediaResource
    {
        if ($denied = $this->authorizeCollectionAccess($user, false)) {
            return $denied;
        }

        if (! $user->media()->where('media_id', $media->id)->exists()) {
            return response()->json([
                'message' => 'Media tidak ditemukan di koleksi pengguna.',
            ], 404);
        }

        $user->media()->updateExistingPivot($media->id, [
            'progress' => $request->validated()['progress'],
        ]);

        $updatedMedia = $user->media()->findOrFail($media->id);

        return (new MediaResource($updatedMedia))
            ->additional(['message' => 'Progres media berhasil diperbarui.']);
    }

    public function destroy(User $user, Media $media): JsonResponse
    {
        if ($denied = $this->authorizeCollectionAccess($user, false)) {
            return $denied;
        }

        if (! $user->media()->where('media_id', $media->id)->exists()) {
            return response()->json([
                'message' => 'Media tidak ditemukan di koleksi pengguna.',
            ], 404);
        }

        $user->media()->detach($media->id);

        return response()->json([
            'message' => "Media '{$media->title}' berhasil dihapus dari koleksi pengguna.",
        ]);
    }
}
