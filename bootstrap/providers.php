<?php

use App\Providers\AppServiceProvider;
use App\Providers\FortifyServiceProvider;
use App\Sync\SyncServiceProvider;

return [
    AppServiceProvider::class,
    FortifyServiceProvider::class,
    SyncServiceProvider::class,
];
