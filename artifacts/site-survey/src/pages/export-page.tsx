import { useState, useEffect } from 'react';
import { useLocation, useParams } from 'wouter';
import { getProject, getEntriesByProject, getProjectStats, deleteProject, type Project, type EquipmentEntry, type EquipmentType, EQUIPMENT_LABELS } from '@/lib/db';
import { exportProject } from '@/lib/export';
import { ArrowLeft, Download, Trash2, FileSpreadsheet, Camera, AlertTriangle, CheckCircle2 } from 'lucide-react';

export default function ExportPage() {
  const params = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const [project, setProject] = useState<Project | null>(null);
  const [entries, setEntries] = useState<EquipmentEntry[]>([]);
  const [stats, setStats] = useState<Record<EquipmentType, number> | null>(null);
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [params.id]);

  async function loadData() {
    setLoading(true);
    const p = await getProject(params.id!);
    if (!p) {
      navigate('/');
      return;
    }
    setProject(p);
    const e = await getEntriesByProject(params.id!);
    setEntries(e);
    const s = await getProjectStats(params.id!);
    setStats(s);
    setLoading(false);
  }

  async function handleExport() {
    setExporting(true);
    try {
      await exportProject(params.id!);
    } catch (err) {
      console.error(err);
      alert('Export failed. Please try again.');
    } finally {
      setExporting(false);
    }
  }

  async function handleDeleteProject() {
    setDeleting(true);
    try {
      await exportProject(params.id!);
      await deleteProject(params.id!);
      navigate('/');
    } catch (err) {
      console.error(err);
      alert('Failed to export and delete. Please try again.');
    } finally {
      setDeleting(false);
    }
  }

  if (loading || !project || !stats) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-3 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  const totalEntries = entries.length;
  const totalPhotos = entries.reduce((sum, e) => sum + e.photos.length, 0);
  const typesUsed = Object.entries(stats).filter(([, count]) => count > 0);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 bg-card/80 backdrop-blur-xl border-b border-border">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center gap-3">
          <button onClick={() => navigate(`/project/${params.id}`)} className="p-2 -ml-2 rounded-xl hover:bg-muted transition-colors">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <div className="flex-1">
            <h1 className="text-lg font-bold text-foreground">Export & Manage</h1>
            <p className="text-xs text-muted-foreground">{project.name}</p>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        <div className="bg-card rounded-2xl border border-border p-6">
          <h2 className="text-base font-semibold text-foreground mb-4">Project Summary</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-primary">{totalEntries}</div>
              <div className="text-xs text-muted-foreground mt-1">Total Forms</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-chart-2">{totalPhotos}</div>
              <div className="text-xs text-muted-foreground mt-1">Total Photos</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-chart-3">{typesUsed.length}</div>
              <div className="text-xs text-muted-foreground mt-1">Equipment Types</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-chart-4">
                {entries.filter((e) => e.data['arcFlashLabel'] === 'Yes').length}
              </div>
              <div className="text-xs text-muted-foreground mt-1">Arc Flash Labels</div>
            </div>
          </div>

          {typesUsed.length > 0 && (
            <div className="border-t border-border pt-4">
              <h3 className="text-sm font-medium text-foreground mb-3">Entries by Equipment Type</h3>
              <div className="space-y-2">
                {typesUsed.map(([type, count]) => (
                  <div key={type} className="flex items-center justify-between py-2 px-3 rounded-lg bg-muted/50">
                    <span className="text-sm text-foreground">{EQUIPMENT_LABELS[type as EquipmentType]}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">{count}</span>
                      <span className="text-xs text-muted-foreground">
                        {count === 1 ? 'entry' : 'entries'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="bg-card rounded-2xl border border-border p-6">
          <h2 className="text-base font-semibold text-foreground mb-2">Export Data</h2>
          <p className="text-sm text-muted-foreground mb-4">
            Download all survey data as an Excel file with photos in a ZIP archive.
          </p>
          <div className="flex items-start gap-3 p-3 rounded-xl bg-primary/5 border border-primary/10 mb-4">
            <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <div className="text-sm text-foreground">
              <p className="font-medium">What's included:</p>
              <ul className="mt-1 space-y-0.5 text-muted-foreground text-xs">
                <li>Excel file with separate sheets for each equipment type</li>
                <li>Summary sheet with project info and entry counts</li>
                <li>All photos organized in folders by equipment type and name</li>
              </ul>
            </div>
          </div>
          <button
            onClick={handleExport}
            disabled={exporting || totalEntries === 0}
            className="w-full flex items-center justify-center gap-2 py-3 bg-primary text-primary-foreground rounded-xl text-sm font-medium shadow-md hover:opacity-90 transition-opacity disabled:opacity-40"
          >
            <Download className="w-4 h-4" />
            {exporting ? 'Preparing Download...' : `Download Project (${totalEntries} entries, ${totalPhotos} photos)`}
          </button>
        </div>

        <div className="bg-card rounded-2xl border border-destructive/30 p-6">
          <h2 className="text-base font-semibold text-destructive mb-2">Delete Project</h2>
          <p className="text-sm text-muted-foreground mb-4">
            Export and delete this project. The data will be downloaded automatically before deletion.
          </p>

          {!showDeleteConfirm ? (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              disabled={totalEntries === 0}
              className="w-full flex items-center justify-center gap-2 py-3 bg-destructive text-destructive-foreground rounded-xl text-sm font-medium shadow-md hover:opacity-90 transition-opacity disabled:opacity-40"
            >
              <Trash2 className="w-4 h-4" />
              Delete Project (Downloads Data First)
            </button>
          ) : (
            <div className="space-y-3">
              <div className="flex items-start gap-3 p-3 rounded-xl bg-destructive/10 border border-destructive/20">
                <AlertTriangle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-medium text-destructive">Are you sure?</p>
                  <p className="text-muted-foreground text-xs mt-0.5">
                    This will download all data (Excel + photos) and then permanently delete the project with all {totalEntries} entries and {totalPhotos} photos from this device.
                  </p>
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={handleDeleteProject}
                  disabled={deleting}
                  className="flex-1 flex items-center justify-center gap-2 py-3 bg-destructive text-destructive-foreground rounded-xl text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-40"
                >
                  <Trash2 className="w-4 h-4" />
                  {deleting ? 'Exporting & Deleting...' : 'Yes, Export & Delete'}
                </button>
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={deleting}
                  className="flex-1 py-3 bg-secondary text-secondary-foreground rounded-xl text-sm font-medium hover:opacity-80 transition-opacity"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
