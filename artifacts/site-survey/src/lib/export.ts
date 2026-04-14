import * as XLSX from 'xlsx';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { getEntriesByProject, getPhoto, getProject, EQUIPMENT_LABELS, type EquipmentEntry, type EquipmentType } from './db';
import { EQUIPMENT_FIELDS } from './equipment-fields';

export async function exportProject(projectId: string): Promise<void> {
  const project = await getProject(projectId);
  if (!project) throw new Error('Project not found');

  const entries = await getEntriesByProject(projectId);
  const zip = new JSZip();

  const wb = XLSX.utils.book_new();

  const equipmentTypes = Object.keys(EQUIPMENT_LABELS) as EquipmentType[];
  for (const eqType of equipmentTypes) {
    const typeEntries = entries.filter((e) => e.type === eqType);
    const fields = EQUIPMENT_FIELDS[eqType];
    const headers = fields.map((f) => f.label);
    headers.push('Photos Count');

    const rows: string[][] = [];
    for (const entry of typeEntries) {
      const row = fields.map((f) => entry.data[f.name] || '');
      row.push(String(entry.photos.length));
      rows.push(row);
    }

    const wsData = [headers, ...rows];
    const ws = XLSX.utils.aoa_to_sheet(wsData);

    const colWidths = headers.map((h, i) => {
      let max = h.length;
      for (const row of rows) {
        if (row[i] && row[i].length > max) max = row[i].length;
      }
      return { wch: Math.min(max + 2, 40) };
    });
    ws['!cols'] = colWidths;

    const sheetName = EQUIPMENT_LABELS[eqType].substring(0, 31);
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
  }

  const summaryData = [
    ['Project Name', project.name],
    ['Survey Name / ID', project.surveyName || ''],
    ['Location', project.location],
    ['Client', project.client],
    ['Date', project.date],
    [''],
    ['Equipment Type', 'Count'],
  ];
  for (const eqType of equipmentTypes) {
    const count = entries.filter((e) => e.type === eqType).length;
    if (count > 0) {
      summaryData.push([EQUIPMENT_LABELS[eqType], String(count)]);
    }
  }
  summaryData.push(['', '']);
  summaryData.push(['Total Entries', String(entries.length)]);

  const summaryWs = XLSX.utils.aoa_to_sheet(summaryData);
  summaryWs['!cols'] = [{ wch: 30 }, { wch: 20 }];
  XLSX.utils.book_append_sheet(wb, summaryWs, 'Summary', true);

  const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  zip.file(`${project.name}_Survey_Data.xlsx`, excelBuffer);

  const photosFolder = zip.folder('Photos');
  if (photosFolder) {
    for (const entry of entries) {
      const eqLabel = EQUIPMENT_LABELS[entry.type];
      const entryName = (entry.data['name'] || entry.id).replace(/[/\\?%*:|"<>]/g, '-');
      const entryFolder = photosFolder.folder(`${eqLabel}`);
      if (entryFolder) {
        for (let i = 0; i < entry.photos.length; i++) {
          const blob = await getPhoto(entry.photos[i]);
          if (blob) {
            const ext = blob.type.includes('png') ? 'png' : 'jpg';
            const paddedIndex = String(i + 1).padStart(2, '0');
            entryFolder.file(`${entryName}_${paddedIndex}.${ext}`, blob);
          }
        }
      }
    }
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  saveAs(zipBlob, `${project.name}_Site_Survey.zip`);
}
