'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { StudyForm } from '@/components/StudyForm';
import { useToast } from '@/components/Toast';
import { Icon } from '@/components/Icon';
import { useT } from '@/lib/prefs';

export default function NewStudyPage() {
  const router = useRouter();
  const toast = useToast();
  const t = useT();
  return (
    <main className="page narrow">
      <Link className="back" href="/studies">
        <Icon name="arrowLeft" size={16} />
        {t.common.myStudies}
      </Link>
      <div className="stack-sm">
        <p className="eyebrow">{t.newStudy.eyebrow}</p>
        <h1>{t.newStudy.title}</h1>
        <p className="muted">{t.newStudy.lead}</p>
      </div>
      <StudyForm
        submitLabel={t.studies.createStudy}
        onCancel={() => router.push('/studies')}
        onSubmit={async (input) => {
          const study = await api.createStudy(input);
          toast(t.newStudy.created);
          router.push(`/studies/${study.id}`);
        }}
      />
    </main>
  );
}
