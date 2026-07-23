<?php

namespace App\Http\Controllers;

use App\Models\Drug;
use App\Models\DrugForm;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use PhpOffice\PhpSpreadsheet\IOFactory;

/**
 * Drug catalog (ported from DCMIS Livewire\Prescription\Drugs):
 * paginated searchable list, CRUD and CSV/XLSX bulk import.
 */
class DrugController extends Controller
{
    private const RULES = [
        'name' => 'required|string|max:255',
        'generic_name' => 'nullable|string|max:255',
        'form' => 'nullable|string|max:64',
        'strength' => 'nullable|string|max:64',
    ];

    public function index(Request $request): Response
    {
        $filters = $request->only(['search']);

        $drugs = Drug::search($filters['search'] ?? null)
            ->orderBy('name')
            ->paginate(15)
            ->withQueryString()
            ->through(fn (Drug $d) => [
                'id' => $d->id,
                'name' => $d->name,
                'generic_name' => $d->generic_name,
                'form' => $d->form,
                'strength' => $d->strength,
            ]);

        return Inertia::render('prescription/drugs', [
            'drugs' => $drugs,
            'forms' => DrugForm::orderBy('sort_order')->orderBy('id')
                ->get(['id', 'name', 'name_dari', 'sort_order']),
            'filters' => $filters,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        Drug::create($request->validate(self::RULES));

        return back();
    }

    public function update(Request $request, Drug $drug): RedirectResponse
    {
        $drug->update($request->validate(self::RULES));

        return back();
    }

    public function destroy(Drug $drug): RedirectResponse
    {
        $drug->delete();

        return back();
    }

    /**
     * Bulk import from CSV (native) or XLSX/XLS (phpoffice/phpspreadsheet).
     * Expects a header row containing at least "name"; optional columns
     * generic_name, form, strength — case-insensitive, any order.
     */
    public function import(Request $request): RedirectResponse
    {
        $request->validate([
            'file' => 'required|file|mimes:xlsx,xls,csv,txt|max:5120',
        ]);

        $file = $request->file('file');
        $extension = strtolower($file->getClientOriginalExtension());

        $rows = in_array($extension, ['xlsx', 'xls'], true)
            ? $this->rowsFromSpreadsheet($file->getRealPath())
            : $this->rowsFromCsv($file->getRealPath());

        if (empty($rows)) {
            throw ValidationException::withMessages([
                'file' => 'The import file is empty.',
            ]);
        }

        // Header row: name (required), generic_name, form, strength.
        $header = array_map(fn ($h) => strtolower(trim((string) $h)), $rows[0]);
        $nameIdx = array_search('name', $header, true);
        $genericIdx = array_search('generic_name', $header, true);
        $formIdx = array_search('form', $header, true);
        $strengthIdx = array_search('strength', $header, true);

        if ($nameIdx === false) {
            throw ValidationException::withMessages([
                'file' => 'The import file is missing the required "name" column.',
            ]);
        }

        $count = 0;
        foreach (array_slice($rows, 1) as $row) {
            $name = trim((string) ($row[$nameIdx] ?? ''));
            if ($name === '') {
                continue;
            }

            Drug::create([
                'name' => $name,
                'generic_name' => $genericIdx !== false ? (trim((string) ($row[$genericIdx] ?? '')) ?: null) : null,
                'form' => $formIdx !== false ? (trim((string) ($row[$formIdx] ?? '')) ?: null) : null,
                'strength' => $strengthIdx !== false ? (trim((string) ($row[$strengthIdx] ?? '')) ?: null) : null,
            ]);
            $count++;
        }

        return back()->with('importedCount', $count);
    }

    /** @return array<int, array<int, string|null>> */
    private function rowsFromSpreadsheet(string $path): array
    {
        if (! class_exists(IOFactory::class)) {
            throw ValidationException::withMessages([
                'file' => 'XLSX import is unavailable — upload a CSV file instead.',
            ]);
        }

        $spreadsheet = IOFactory::load($path);

        return $spreadsheet->getActiveSheet()->toArray(null, true, true, false);
    }

    /** @return array<int, array<int, string|null>> */
    private function rowsFromCsv(string $path): array
    {
        $rows = [];
        $handle = fopen($path, 'r');
        if ($handle === false) {
            return $rows;
        }

        while (($row = fgetcsv($handle)) !== false) {
            $rows[] = $row;
        }
        fclose($handle);

        // Strip a UTF-8 BOM from the very first cell (common in Excel CSVs).
        if (isset($rows[0][0]) && is_string($rows[0][0])) {
            $rows[0][0] = preg_replace('/^\xEF\xBB\xBF/', '', $rows[0][0]);
        }

        return $rows;
    }
}
