'use client';

import { useState } from 'react';
import { useT } from '@/lib/prefs';
import { Icon } from './Icon';

/** Password field with a show/hide toggle. */
export function PasswordInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const [visible, setVisible] = useState(false);
  const t = useT();
  return (
    <div className="pw">
      <input {...props} type={visible ? 'text' : 'password'} />
      <button type="button" onClick={() => setVisible((v) => !v)} aria-label={visible ? t.auth.hidePassword : t.auth.showPassword}>
        <Icon name={visible ? 'eyeOff' : 'eye'} size={18} />
      </button>
    </div>
  );
}
