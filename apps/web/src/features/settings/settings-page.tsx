import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Upload, RefreshCw, Linkedin } from 'lucide-react';
import { useResyncLinkedIn } from '@/lib/queries';
import { api } from '@/lib/api';
import { useTheme } from '@/app/theme-provider';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';

/** Settings: appearance, LinkedIn re-sync, importing real connections. */
export function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const resync = useResyncLinkedIn();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [csvImporting, setCsvImporting] = useState(false);
  const [csvResult, setCsvResult] = useState<number | null>(null);

  async function handleCsvUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvImporting(true);
    setCsvResult(null);
    try {
      const text = await file.text();
      const res = await api.post<{ imported: number }>('/connections/import', {
        source: 'csv',
        payload: text,
      });
      setCsvResult(res.imported);
      await queryClient.invalidateQueries();
      toast(`Imported ${res.imported} connections`);
    } catch {
      toast('Could not import that CSV', 'error');
    } finally {
      setCsvImporting(false);
      e.target.value = '';
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">Settings</h1>
        <p className="text-sm text-muted">
          Appearance and data sources. Your profile and skills live in the
          Profile page.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
        </CardHeader>
        <CardContent className="flex gap-2">
          {(['light', 'dark'] as const).map((t) => (
            <Button
              key={t}
              variant={theme === t ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setTheme(t)}
              className="capitalize"
            >
              {t}
            </Button>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Linkedin className="h-4 w-4 text-primary" />
            LinkedIn
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted">
            Re-sync your profile and network from LinkedIn. (In this build the
            network is simulated — real LinkedIn has no connections API.)
          </p>
          <Button
            size="sm"
            onClick={() =>
              resync.mutate(undefined, {
                onSuccess: (d) =>
                  toast(`Synced ${d.importedConnections} connections`),
                onError: () => toast('Re-sync failed', 'error'),
              })
            }
            disabled={resync.isPending}
          >
            <RefreshCw className="h-4 w-4" />
            {resync.isPending ? 'Syncing…' : 'Re-sync from LinkedIn'}
          </Button>
          {resync.data && (
            <p className="text-sm text-success">
              Synced {resync.data.importedConnections} connections.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-4 w-4 text-primary" />
            Import your real connections (CSV)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted">
            LinkedIn has no API for connections, so the way to import your real
            network is your own export: LinkedIn → Settings → Data Privacy → Get
            a copy of your data → Connections. Upload the{' '}
            <span className="font-medium">Connections.csv</span> below — the
            file's preamble is handled automatically.
          </p>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-default bg-surface-2 px-3 h-9 text-sm hover:bg-surface-hover">
            <Upload className="h-4 w-4" />
            {csvImporting ? 'Importing…' : 'Upload Connections.csv'}
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={handleCsvUpload}
            />
          </label>
          {csvResult != null && (
            <p className="text-sm text-success">
              Imported {csvResult} connection{csvResult === 1 ? '' : 's'}.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
