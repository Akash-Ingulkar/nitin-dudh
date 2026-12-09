<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\MilkRate;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MilkRateController extends Controller
{
    /** Current rates + full history for both types. */
    public function index(): JsonResponse
    {
        $history = MilkRate::orderByDesc('effective_from')->orderByDesc('id')->get();
        $current = MilkRate::currentRates();

        return response()->json([
            'current' => $current,
            'history' => $history,
        ]);
    }

    /** Set a new rate for cow or buffalo, effective from a given date. */
    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'type'           => 'required|in:cow,buffalo',
            'rate_per_liter' => 'required|numeric|min:0.01',
            'effective_from' => 'required|date',
        ]);

        $rate = MilkRate::create([
            'type'           => $request->type,
            'rate_per_liter' => $request->rate_per_liter,
            'effective_from' => $request->effective_from,
        ]);

        return response()->json([
            'message' => ucfirst($request->type) . ' milk rate updated.',
            'rate'    => $rate,
            'current' => MilkRate::currentRates(),
        ], 201);
    }
}
