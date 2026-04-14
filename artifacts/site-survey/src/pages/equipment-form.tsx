import { useState, useRef } from 'react';
import { useLocation, useParams } from 'wouter';
import { createEntry, type EquipmentType, EQUIPMENT_LABELS } from '@/lib/db';
import { getSections } from '@/lib/equipment-fields';
import { ArrowLeft, Camera, X, Save, ChevronDown, ChevronUp } from 'lucide-react';

export default function EquipmentForm() {
  const params = useParams<{ id: string; type: string }>();
  const [, navigate] = useLocation();
  const type = params.type as EquipmentType;
  const [data, setData] = useState<Record<string, string>>({});
  const [photos, setPhotos] = useState<{ blob: Blob; url: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['all']));
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sections = getSections(type, data);

  function handleChange(name: string, value: string) {
    setData((prev) => ({ ...prev, [name]: value }));
  }

  function handlePhotoAdd(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files) return;
    const newPhotos: { blob: Blob; url: string }[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      newPhotos.push({ blob: file, url: URL.createObjectURL(file) });
    }
    setPhotos((prev) => [...prev, ...newPhotos]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function removePhoto(index: number) {
    setPhotos((prev) => {
      const updated = [...prev];
      URL.revokeObjectURL(updated[index].url);
      updated.splice(index, 1);
      return updated;
    });
  }

  async function handleSave() {
    setSaving(true);
    try {
      await createEntry(params.id!, type, data, photos.map((p) => p.blob));
      navigate(`/project/${params.id}`);
    } catch (err) {
      console.error(err);
      alert('Failed to save. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  function toggleSection(section: string) {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(section)) next.delete(section);
      else next.add(section);
      return next;
    });
  }

  const isSectionExpanded = (section: string) => expandedSections.has('all') || expandedSections.has(section);

  const hasRequiredEmpty = sections.some((s) =>
    s.fields.some((f) => f.required && !data[f.name]?.trim())
  );

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 bg-card/80 backdrop-blur-xl border-b border-border">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center gap-3">
          <button onClick={() => navigate(`/project/${params.id}`)} className="p-2 -ml-2 rounded-xl hover:bg-muted transition-colors">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <div className="flex-1">
            <h1 className="text-lg font-bold text-foreground">New {EQUIPMENT_LABELS[type]}</h1>
            <p className="text-xs text-muted-foreground">Fill in the equipment details</p>
          </div>
          <button
            onClick={handleSave}
            disabled={saving || hasRequiredEmpty}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-medium shadow-sm hover:opacity-90 transition-opacity disabled:opacity-40"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-4">
        {sections.map(({ section, fields }) => (
          <div key={section} className="bg-card rounded-2xl border border-border overflow-hidden">
            <button
              onClick={() => toggleSection(section)}
              className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-muted/50 transition-colors"
            >
              <h3 className="text-sm font-semibold text-foreground">{section}</h3>
              {isSectionExpanded(section) ? (
                <ChevronUp className="w-4 h-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="w-4 h-4 text-muted-foreground" />
              )}
            </button>
            {isSectionExpanded(section) && (
              <div className="px-5 pb-5 space-y-4">
                {fields.map((field) => (
                  <div key={field.name}>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      {field.label}
                      {field.required ? (
                        <span className="text-destructive ml-1">*</span>
                      ) : (
                        <span className="text-muted-foreground ml-1.5 text-xs font-normal">(Optional)</span>
                      )}
                    </label>
                    {field.type === 'dropdown' ? (
                      <select
                        value={data[field.name] || ''}
                        onChange={(e) => handleChange(field.name, e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all appearance-none"
                      >
                        <option value="">Select...</option>
                        {field.options?.map((opt) => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                    ) : field.type === 'number' ? (
                      <input
                        type="number"
                        min="0"
                        value={data[field.name] || ''}
                        onChange={(e) => handleChange(field.name, e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                        placeholder="0"
                      />
                    ) : (
                      <input
                        type="text"
                        value={data[field.name] || ''}
                        onChange={(e) => handleChange(field.name, e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                        placeholder={`Enter ${field.label.toLowerCase()}`}
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}

        <div className="bg-card rounded-2xl border border-border overflow-hidden">
          <div className="px-5 py-4">
            <h3 className="text-sm font-semibold text-foreground mb-3">Photos</h3>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              capture="environment"
              onChange={handlePhotoAdd}
              className="hidden"
            />
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
              {photos.map((photo, i) => (
                <div key={i} className="relative aspect-square rounded-xl overflow-hidden border border-border group">
                  <img src={photo.url} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" />
                  <button
                    onClick={() => removePhoto(i)}
                    className="absolute top-1 right-1 p-1 rounded-lg bg-black/60 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              <button
                onClick={() => fileInputRef.current?.click()}
                className="aspect-square rounded-xl border-2 border-dashed border-border flex flex-col items-center justify-center gap-1.5 text-muted-foreground hover:border-primary hover:text-primary transition-colors"
              >
                <Camera className="w-6 h-6" />
                <span className="text-[10px] font-medium">Add Photo</span>
              </button>
            </div>
          </div>
        </div>

        <div className="pb-6">
          <button
            onClick={handleSave}
            disabled={saving || hasRequiredEmpty}
            className="w-full py-3 bg-primary text-primary-foreground rounded-xl text-sm font-medium shadow-md hover:opacity-90 transition-opacity disabled:opacity-40"
          >
            {saving ? 'Saving Entry...' : 'Save Entry'}
          </button>
          {hasRequiredEmpty && (
            <p className="text-xs text-destructive mt-2 text-center">Please fill in all required fields marked with *</p>
          )}
        </div>
      </main>
    </div>
  );
}
