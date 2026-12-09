<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

// Monthly bill generation — runs on the 1st of each month
Schedule::command('bills:generate')->monthlyOn(1, '00:05');

// Daily payment reminders — runs every morning
Schedule::command('reminders:send')->dailyAt('09:00');

// Auto-allocate each employee's default daily milk — runs just after midnight,
// before deliveries start, so admin doesn't have to allocate manually every day.
Schedule::command('allocations:auto-generate')->dailyAt('00:10');
