<?php

use App\Sync\Http\Controllers\SyncServerController;
use App\Sync\Http\Middleware\VerifySyncToken;
use Illuminate\Support\Facades\Route;

/*
| Server-role endpoints. Loaded by SyncServiceProvider only when
| SYNC_ROLE is 'server' or 'both'. Stateless (no web/session/CSRF) — auth is the
| per-client bearer token checked by VerifySyncToken.
*/

Route::prefix('sync/v1')
    ->middleware([VerifySyncToken::class])
    ->group(function () {
        Route::post('/have', [SyncServerController::class, 'have']);
        Route::post('/object/{hash}', [SyncServerController::class, 'putObject']);
        Route::get('/object/{hash}', [SyncServerController::class, 'getObject']);
        Route::post('/commit', [SyncServerController::class, 'commit']);
        Route::get('/latest', [SyncServerController::class, 'latest']);
    });
