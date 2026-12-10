<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\MediaController;
use App\Http\Controllers\Api\UserCollectionController;
use Illuminate\Support\Facades\Route;

// ======================================================
// PUBLIC ROUTES (Tidak membutuhkan JWT token)
// ======================================================
Route::prefix('auth')->group(function () {
    Route::post('register', [AuthController::class, 'register']);
    Route::post('login', [AuthController::class, 'login']);
});

Route::apiResource('media', MediaController::class)
    ->only(['index', 'show'])
    ->parameters(['media' => 'media']);

// ======================================================
// PROTECTED ROUTES (Wajib login / Bearer JWT valid)
// ======================================================
Route::middleware('auth:api')->group(function () {
    // Auth endpoints untuk user yang sudah login
    Route::prefix('auth')->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::post('logout', [AuthController::class, 'logout']);
    });

    // Koleksi pribadi user (semua user yang login: user & creator)
    Route::prefix('users/{user}/collection')->group(function () {
        Route::get('/', [UserCollectionController::class, 'index']);
        Route::post('/', [UserCollectionController::class, 'store']);
        Route::patch('/{media}', [UserCollectionController::class, 'update']);
        Route::delete('/{media}', [UserCollectionController::class, 'destroy']);
    });

    // ==================================================
    // CREATOR ONLY ROUTES (Wajib auth:api + role:creator)
    // ==================================================
    Route::middleware('role:creator')->group(function () {
        // Pengelolaan katalog media FlipPlay (write ops + file upload)
        Route::apiResource('media', MediaController::class)
            ->except(['index', 'show'])
            ->parameters(['media' => 'media']);

        // Creator Studio — CRUD Media FlipPlay + Upload Thumbnail (terpadu)
        Route::prefix('creator-studio')->group(function () {
            Route::apiResource('media', MediaController::class)
                ->parameters(['media' => 'media'])
                ->names('creator-studio.media');
        });
    });
});
