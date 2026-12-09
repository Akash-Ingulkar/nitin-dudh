<?php

use Illuminate\Support\Facades\Route;

// Serve the built React SPA for every route except /api/* (and Laravel's own asset paths).
Route::get('/{any}', function () {
    return view('spa');
})->where('any', '^(?!api).*$');
