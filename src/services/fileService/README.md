# File Service

Exports application data (meanings, phrases) from the zustand store to a downloadable JSON backup.

## Usage

```ts
import { exportBackup, getExportJson } from './exportFile';

// Downloads learn-phrases_<timestamp>.json
exportBackup();

// Downloads learn-phrases_<timestamp>_backup_before_import.json
exportBackup({ filenameSuffix: 'backup_before_import' });

// Get JSON string without triggering download
const json = getExportJson();
```

## API

| Function | Returns | Description |
|---|---|---|
| `exportBackup(options?)` | `void` | Serialises current store state as a backup and triggers a browser download |
| `getExportJson()` | `string` | Returns `ExportData` as a JSON string (no download) |
