<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreMediaRequest;
use App\Http\Requests\UpdateMediaRequest;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Storage;

class MediaController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Media::query();

        $keyword = $request->query('title', $request->query('search'));
        if (is_string($keyword) && trim($keyword) !== '') {
            $query->where('title', 'LIKE', '%' . trim($keyword) . '%');
        }

        $type = $request->query('type');
        if (in_array($type, ['anime', 'manga'], true)) {
            $query->where('type', $type);
        }

        return MediaResource::collection($query->orderBy('id')->get());
    }

    public function store(StoreMediaRequest $request): JsonResponse
    {
        $data = $request->safe()->except(['thumbnail']);

        if ($request->hasFile('thumbnail')) {
            $data['file_path'] = $request->file('thumbnail')->store('media', 'public');
        }

        $media = Media::create($data);
        $media->refresh();

        return (new MediaResource($media))
            ->additional(['message' => 'Media berhasil ditambahkan ke katalog FlipPlay.'])
            ->response()
            ->setStatusCode(201);
    }

    public function show(Media $media): MediaResource
    {
        $media->load('users');

        return new MediaResource($media);
    }

    public function update(UpdateMediaRequest $request, Media $media): MediaResource
    {
        $data = $request->safe()->except(['thumbnail']);

        if ($request->hasFile('thumbnail')) {
            if ($media->file_path && Storage::disk('public')->exists($media->file_path)) {
                Storage::disk('public')->delete($media->file_path);
            }

            $data['file_path'] = $request->file('thumbnail')->store('media', 'public');
        }

        $media->update($data);

        return (new MediaResource($media->fresh()))
            ->additional(['message' => 'Data media berhasil diperbarui.']);
    }

    public function destroy(Media $media): JsonResponse
    {
        if ($media->file_path && Storage::disk('public')->exists($media->file_path)) {
            Storage::disk('public')->delete($media->file_path);
        }

        $title = $media->title;
        $media->delete();

        return response()->json([
            'message' => "Media '{$title}' berhasil dihapus dari katalog.",
        ]);
    }
}
