import { useEffect, useState } from 'react';
import {
  GraduationCap,
  Briefcase,
  FolderGit2,
  Award,
  Trophy,
  HeartHandshake,
  Sparkles,
  Languages as LanguagesIcon,
  Upload,
  Save,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  Education,
  Experience,
  Project,
  StructuredResume,
} from '@hashi/shared-types';
import {
  useStructuredProfile,
  useUpdateStructuredProfile,
  useUploadResume,
} from '@/lib/queries';
import { useAuth } from '@/app/auth-provider';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';

/** Rich, editable profile populated from LinkedIn + resume. */
export function ProfilePage() {
  const { user } = useAuth();
  const { data, isLoading } = useStructuredProfile();
  const save = useUpdateStructuredProfile();
  const { toast } = useToast();
  const [draft, setDraft] = useState<StructuredResume | null>(null);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (data && !editing) setDraft(data);
  }, [data, editing]);

  if (isLoading || !draft) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  function update(patch: Partial<StructuredResume>) {
    setDraft((d) => (d ? { ...d, ...patch } : d));
  }

  async function handleSave() {
    if (!draft) return;
    try {
      await save.mutateAsync(draft);
      setEditing(false);
      toast('Profile saved');
    } catch {
      toast('Could not save profile', 'error');
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Profile</h1>
        {editing ? (
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setEditing(false);
                if (data) setDraft(data);
              }}
            >
              Cancel
            </Button>
            <Button size="sm" onClick={handleSave} disabled={save.isPending}>
              <Save className="h-4 w-4" />
              {save.isPending ? 'Saving…' : 'Save'}
            </Button>
          </div>
        ) : (
          <Button size="sm" onClick={() => setEditing(true)}>
            <Pencil className="h-4 w-4" />
            Edit profile
          </Button>
        )}
      </div>

      <ResumeUploader />

      {/* Header */}
      <Card>
        <CardContent className="pt-5 flex items-start gap-4">
          <Avatar name={user?.fullName ?? draft.fullName ?? 'You'} size={56} />
          <div className="flex-1 min-w-0 space-y-2">
            <p className="text-lg font-semibold">
              {user?.fullName ?? draft.fullName}
            </p>
            {editing ? (
              <input
                value={draft.headline ?? ''}
                onChange={(e) => update({ headline: e.target.value })}
                placeholder="Headline (e.g. Backend Engineer)"
                className="w-full h-9 rounded-lg border border-default bg-surface-2 px-3 text-sm outline-none focus:ring-focus"
              />
            ) : (
              <p className="text-sm text-muted">{draft.headline}</p>
            )}
            {editing ? (
              <textarea
                value={draft.summary ?? ''}
                onChange={(e) => update({ summary: e.target.value })}
                rows={3}
                placeholder="Short summary about you"
                className="w-full rounded-lg border border-default bg-surface-2 p-3 text-sm outline-none focus:ring-focus resize-y"
              />
            ) : (
              draft.summary && (
                <p className="text-sm text-muted-2">{draft.summary}</p>
              )
            )}
          </div>
        </CardContent>
      </Card>

      <SkillsSection
        title="Skills"
        icon={Sparkles}
        items={draft.skills}
        editing={editing}
        onChange={(skills) => update({ skills })}
      />

      <EducationSection
        education={draft.education}
        editing={editing}
        onChange={(education) => update({ education })}
      />

      <ExperienceSection
        experience={draft.experience}
        editing={editing}
        onChange={(experience) => update({ experience })}
      />

      <ProjectsSection
        projects={draft.projects}
        editing={editing}
        onChange={(projects) => update({ projects })}
      />

      <ListSection
        title="Achievements"
        icon={Award}
        items={draft.achievements}
        editing={editing}
        onChange={(achievements) => update({ achievements })}
      />

      <ListSection
        title="Sports"
        icon={Trophy}
        items={draft.sports}
        editing={editing}
        onChange={(sports) => update({ sports })}
      />

      <ListSection
        title="Volunteering"
        icon={HeartHandshake}
        items={draft.volunteering}
        editing={editing}
        onChange={(volunteering) => update({ volunteering })}
      />

      <SkillsSection
        title="Interests"
        icon={Sparkles}
        items={draft.interests}
        editing={editing}
        onChange={(interests) => update({ interests })}
      />

      <SkillsSection
        title="Languages"
        icon={LanguagesIcon}
        items={draft.languages}
        editing={editing}
        onChange={(languages) => update({ languages })}
      />
    </div>
  );
}

function ResumeUploader() {
  const upload = useUploadResume();
  const { toast } = useToast();
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);

  async function fromFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const content = await file.text();
    try {
      await upload.mutateAsync({ fileName: file.name, text: content });
      toast('Resume parsed — profile updated');
    } catch {
      toast('Could not parse resume', 'error');
    }
    e.target.value = '';
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="flex items-center gap-2">
          <Upload className="h-4 w-4 text-primary" />
          Upload resume
        </CardTitle>
        <button
          className="text-xs text-primary"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? 'Hide' : 'Paste text'}
        </button>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted">
          Upload a resume and Hashi fills in your profile sections
          (education, societies, achievements, sports, and more). You can edit
          everything afterwards.
        </p>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-default bg-surface-2 px-3 h-9 text-sm hover:bg-surface-hover">
          <Upload className="h-4 w-4" />
          {upload.isPending ? 'Processing…' : 'Choose file (.txt)'}
          <input
            type="file"
            accept=".txt,text/plain"
            className="hidden"
            onChange={fromFile}
          />
        </label>
        {open && (
          <div className="space-y-2">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={5}
              placeholder="Paste your resume text…"
              className="w-full rounded-lg border border-default bg-surface-2 p-3 text-sm outline-none focus:ring-focus resize-y"
            />
            <Button
              size="sm"
              disabled={text.trim().length < 10 || upload.isPending}
              onClick={() =>
                upload.mutate({ fileName: 'resume.txt', text })
              }
            >
              {upload.isPending ? 'Processing…' : 'Parse resume'}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/* ---------- Reusable section components ---------- */

type IconType = typeof Award;

function SkillsSection({
  title,
  icon: Icon,
  items,
  editing,
  onChange,
}: {
  title: string;
  icon: IconType;
  items: string[];
  editing: boolean;
  onChange: (items: string[]) => void;
}) {
  if (!editing && items.length === 0) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-primary" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {editing ? (
          <input
            value={items.join(', ')}
            onChange={(e) =>
              onChange(
                e.target.value
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean),
              )
            }
            placeholder="Comma-separated"
            className="w-full h-9 rounded-lg border border-default bg-surface-2 px-3 text-sm outline-none focus:ring-focus"
          />
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {items.map((s) => (
              <Badge key={s}>{s}</Badge>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ListSection({
  title,
  icon: Icon,
  items,
  editing,
  onChange,
}: {
  title: string;
  icon: IconType;
  items: string[];
  editing: boolean;
  onChange: (items: string[]) => void;
}) {
  if (!editing && items.length === 0) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-primary" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {editing ? (
          <textarea
            value={items.join('\n')}
            onChange={(e) =>
              onChange(
                e.target.value
                  .split('\n')
                  .map((s) => s.trim())
                  .filter(Boolean),
              )
            }
            rows={Math.max(3, items.length + 1)}
            placeholder="One per line"
            className="w-full rounded-lg border border-default bg-surface-2 p-3 text-sm outline-none focus:ring-focus resize-y"
          />
        ) : (
          <ul className="space-y-1.5 text-sm text-muted list-disc pl-5">
            {items.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function EducationSection({
  education,
  editing,
  onChange,
}: {
  education: Education[];
  editing: boolean;
  onChange: (e: Education[]) => void;
}) {
  if (!editing && education.length === 0) return null;
  function set(i: number, patch: Partial<Education>) {
    onChange(education.map((e, idx) => (idx === i ? { ...e, ...patch } : e)));
  }
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="flex items-center gap-2">
          <GraduationCap className="h-4 w-4 text-primary" />
          Education
        </CardTitle>
        {editing && (
          <button
            className="text-xs text-primary inline-flex items-center gap-1"
            onClick={() =>
              onChange([...education, { school: '', societies: [] }])
            }
          >
            <Plus className="h-3.5 w-3.5" /> Add
          </button>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {education.map((e, i) => (
          <div key={i} className="space-y-1.5">
            {editing ? (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <input
                    value={e.school}
                    onChange={(ev) => set(i, { school: ev.target.value })}
                    placeholder="School"
                    className="flex-1 h-9 rounded-lg border border-default bg-surface-2 px-3 text-sm outline-none focus:ring-focus"
                  />
                  <button
                    className="text-muted-2 hover:text-danger"
                    onClick={() =>
                      onChange(education.filter((_, idx) => idx !== i))
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <input
                  value={e.degree ?? ''}
                  onChange={(ev) => set(i, { degree: ev.target.value })}
                  placeholder="Degree / field"
                  className="w-full h-9 rounded-lg border border-default bg-surface-2 px-3 text-sm outline-none focus:ring-focus"
                />
                <input
                  value={e.societies.join(', ')}
                  onChange={(ev) =>
                    set(i, {
                      societies: ev.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  placeholder="Societies / clubs (comma-separated)"
                  className="w-full h-9 rounded-lg border border-default bg-surface-2 px-3 text-sm outline-none focus:ring-focus"
                />
              </div>
            ) : (
              <div>
                <p className="font-medium">{e.school}</p>
                <p className="text-sm text-muted">
                  {[e.degree, e.field].filter(Boolean).join(' · ')}
                  {e.cgpa ? ` · CGPA ${e.cgpa}` : ''}
                </p>
                {e.societies.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {e.societies.map((s) => (
                      <Badge key={s} tone="primary">
                        {s}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function ExperienceSection({
  experience,
  editing,
  onChange,
}: {
  experience: Experience[];
  editing: boolean;
  onChange: (e: Experience[]) => void;
}) {
  if (!editing && experience.length === 0) return null;
  function set(i: number, patch: Partial<Experience>) {
    onChange(experience.map((e, idx) => (idx === i ? { ...e, ...patch } : e)));
  }
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="flex items-center gap-2">
          <Briefcase className="h-4 w-4 text-primary" />
          Experience
        </CardTitle>
        {editing && (
          <button
            className="text-xs text-primary inline-flex items-center gap-1"
            onClick={() =>
              onChange([
                ...experience,
                { company: '', title: '', isCurrent: false, skills: [] },
              ])
            }
          >
            <Plus className="h-3.5 w-3.5" /> Add
          </button>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {experience.map((e, i) => (
          <div key={i}>
            {editing ? (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <input
                    value={e.title}
                    onChange={(ev) => set(i, { title: ev.target.value })}
                    placeholder="Title"
                    className="flex-1 h-9 rounded-lg border border-default bg-surface-2 px-3 text-sm outline-none focus:ring-focus"
                  />
                  <button
                    className="text-muted-2 hover:text-danger"
                    onClick={() =>
                      onChange(experience.filter((_, idx) => idx !== i))
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <input
                  value={e.company}
                  onChange={(ev) => set(i, { company: ev.target.value })}
                  placeholder="Company"
                  className="w-full h-9 rounded-lg border border-default bg-surface-2 px-3 text-sm outline-none focus:ring-focus"
                />
                <label className="flex items-center gap-2 text-sm text-muted">
                  <input
                    type="checkbox"
                    checked={e.isCurrent}
                    onChange={(ev) => set(i, { isCurrent: ev.target.checked })}
                  />
                  Current role
                </label>
                <textarea
                  value={e.description ?? ''}
                  onChange={(ev) => set(i, { description: ev.target.value })}
                  rows={2}
                  placeholder="What you did"
                  className="w-full rounded-lg border border-default bg-surface-2 p-3 text-sm outline-none focus:ring-focus resize-y"
                />
              </div>
            ) : (
              <div>
                <p className="font-medium">
                  {e.title}
                  {e.company ? ` · ${e.company}` : ''}
                  {e.isCurrent && (
                    <Badge tone="success" className="ml-2">
                      Current
                    </Badge>
                  )}
                </p>
                {e.description && (
                  <p className="text-sm text-muted">{e.description}</p>
                )}
              </div>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function ProjectsSection({
  projects,
  editing,
  onChange,
}: {
  projects: Project[];
  editing: boolean;
  onChange: (p: Project[]) => void;
}) {
  if (!editing && projects.length === 0) return null;
  function set(i: number, patch: Partial<Project>) {
    onChange(projects.map((p, idx) => (idx === i ? { ...p, ...patch } : p)));
  }
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="flex items-center gap-2">
          <FolderGit2 className="h-4 w-4 text-primary" />
          Projects
        </CardTitle>
        {editing && (
          <button
            className="text-xs text-primary inline-flex items-center gap-1"
            onClick={() =>
              onChange([...projects, { name: '', skills: [] }])
            }
          >
            <Plus className="h-3.5 w-3.5" /> Add
          </button>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {projects.map((p, i) => (
          <div key={i}>
            {editing ? (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <input
                    value={p.name}
                    onChange={(ev) => set(i, { name: ev.target.value })}
                    placeholder="Project name"
                    className="flex-1 h-9 rounded-lg border border-default bg-surface-2 px-3 text-sm outline-none focus:ring-focus"
                  />
                  <button
                    className="text-muted-2 hover:text-danger"
                    onClick={() =>
                      onChange(projects.filter((_, idx) => idx !== i))
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <textarea
                  value={p.description ?? ''}
                  onChange={(ev) => set(i, { description: ev.target.value })}
                  rows={2}
                  placeholder="Description"
                  className="w-full rounded-lg border border-default bg-surface-2 p-3 text-sm outline-none focus:ring-focus resize-y"
                />
              </div>
            ) : (
              <div>
                <p className="font-medium">{p.name}</p>
                {p.description && (
                  <p className="text-sm text-muted">{p.description}</p>
                )}
              </div>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
