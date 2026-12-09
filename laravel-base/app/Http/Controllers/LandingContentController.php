<?php

namespace App\Http\Controllers;

use App\Models\SystemSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LandingContentController extends Controller
{
    private const KEY = 'landing_content';

    /** Public: return the saved landing page content (empty object if none saved yet) */
    public function show(): JsonResponse
    {
        $json = SystemSetting::get(self::KEY);
        $data = $json ? json_decode($json, true) : [];

        return response()->json($data ?: new \stdClass());
    }

    /** Admin: save the landing page content */
    public function update(Request $request): JsonResponse
    {
        $data = $request->all();

        SystemSetting::set(self::KEY, json_encode($data), 'landing');

        return response()->json(['message' => 'Landing page content saved successfully.']);
    }
}
