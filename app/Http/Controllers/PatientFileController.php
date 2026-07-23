<?php

namespace App\Http\Controllers;

use App\Models\Patient;
use App\Models\PatientFile;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class PatientFileController extends Controller
{
    public function store(Request $request, Patient $patient): RedirectResponse
    {
        $data = $request->validate([
            'title' => 'required|string|max:255',
            'file_type' => 'required|string|in:xray,lab_result,other',
            'file' => 'required|file|max:10240', // 10MB max
            'description' => 'nullable|string',
            'date' => 'nullable|date',
        ]);

        $file = $request->file('file');

        $patient->patientFiles()->create([
            'title' => $data['title'],
            'file_type' => $data['file_type'],
            'file_path' => $file->store('patient-files', 'public'),
            'file_name' => $file->getClientOriginalName(),
            'description' => $data['description'] ?? null,
            'date' => ($data['date'] ?? null) ?: now(),
        ]);

        return back();
    }

    public function destroy(Patient $patient, PatientFile $patientFile): RedirectResponse
    {
        if ($patientFile->file_path) {
            Storage::disk('public')->delete($patientFile->file_path);
        }

        $patientFile->delete();

        return back();
    }
}
