<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateMediaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $normalized = [];

        foreach (['is_available', 'has_sub_indo', 'is_colored', 'is_completed'] as $booleanField) {
            if (! $this->exists($booleanField)) {
                continue;
            }

            $value = $this->input($booleanField);
            if ($value === '') {
                $normalized[$booleanField] = null;
            } elseif (is_string($value)) {
                $lower = strtolower(trim($value));
                if ($lower === 'true') {
                    $normalized[$booleanField] = true;
                } elseif ($lower === 'false') {
                    $normalized[$booleanField] = false;
                }
            }
        }

        foreach (['total_episodes', 'studio', 'resolution', 'total_chapters', 'author'] as $nullableField) {
            if ($this->exists($nullableField) && $this->input($nullableField) === '') {
                $normalized[$nullableField] = null;
            }
        }

        if ($normalized !== []) {
            $this->merge($normalized);
        }
    }

    public function rules(): array
    {
        $media = $this->route('media');

        return [
            'code' => ['sometimes', 'required', 'string', 'max:50', Rule::unique('media', 'code')->ignore($media)],
            'title' => ['sometimes', 'required', 'string', 'max:255', Rule::unique('media', 'title')->ignore($media)],
            'type' => ['sometimes', 'required', 'in:anime,manga'],
            'genre' => ['sometimes', 'required', 'string', 'max:255'],
            'rating' => ['sometimes', 'required', 'numeric', 'min:0', 'max:10'],
            'synopsis' => ['sometimes', 'required', 'string'],
            'is_available' => ['sometimes', 'boolean'],
            'total_episodes' => ['nullable', 'integer', 'min:1'],
            'studio' => ['nullable', 'string', 'max:255'],
            'resolution' => ['nullable', 'string', 'max:100'],
            'has_sub_indo' => ['nullable', 'boolean'],
            'total_chapters' => ['nullable', 'integer', 'min:1'],
            'author' => ['nullable', 'string', 'max:255'],
            'is_colored' => ['nullable', 'boolean'],
            'is_completed' => ['nullable', 'boolean'],
            'thumbnail' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:10240'],
        ];
    }

    public function messages(): array
    {
        return [
            'code.required' => 'Kode media wajib diisi.',
            'code.unique' => 'Kode media sudah digunakan, silakan pakai kode lain.',
            'title.required' => 'Judul media wajib diisi.',
            'title.unique' => 'Judul media sudah terdaftar di katalog.',
            'type.required' => 'Tipe media wajib dipilih.',
            'type.in' => 'Tipe media hanya boleh anime atau manga.',
            'genre.required' => 'Genre media wajib diisi.',
            'rating.required' => 'Rating media wajib diisi.',
            'rating.numeric' => 'Rating harus berupa angka.',
            'rating.min' => 'Rating minimal 0.',
            'rating.max' => 'Rating maksimal 10.',
            'synopsis.required' => 'Sinopsis media wajib diisi.',
            'total_episodes.required_if' => 'Total episode wajib diisi untuk tipe anime.',
            'total_episodes.integer' => 'Total episode harus berupa bilangan bulat.',
            'total_episodes.min' => 'Total episode minimal 1.',
            'studio.required_if' => 'Studio wajib diisi untuk tipe anime.',
            'total_chapters.required_if' => 'Total chapter wajib diisi untuk tipe manga.',
            'total_chapters.integer' => 'Total chapter harus berupa bilangan bulat.',
            'total_chapters.min' => 'Total chapter minimal 1.',
            'author.required_if' => 'Author wajib diisi untuk tipe manga.',
            'thumbnail.image' => 'File cover harus berupa gambar.',
            'thumbnail.mimes' => 'Format cover harus jpg, jpeg, png, atau webp.',
            'thumbnail.max' => 'Ukuran file cover maksimal 10 MB.',
        ];
    }
}
