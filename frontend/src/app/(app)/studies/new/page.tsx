'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { StudyForm } from '@/components/StudyForm';
import { useToast } from '@/components/Toast';
import { Icon } from '@/components/Icon';

export default function NewStudyPage() {
  const router = useRouter();
  const toast = useToast();
  return (
    <main className="page narrow">
      <Link className="back" href="/studies">
        <Icon name="arrowLeft" size={16} />
        Meus estudos
      </Link>
      <div className="stack-sm">
        <p className="eyebrow">Novo estudo</p>
        <h1>Configurar um estudo CUQ</h1>
        <p className="muted">Três passos. Depois de criar, você recebe o link para enviar aos participantes.</p>
      </div>
      <StudyForm
        submitLabel="Criar estudo"
        onCancel={() => router.push('/studies')}
        onSubmit={async (input) => {
          const study = await api.createStudy(input);
          toast('Estudo criado');
          router.push(`/studies/${study.id}`);
        }}
      />
    </main>
  );
}
