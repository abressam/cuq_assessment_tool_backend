'use client';

import { useEffect, useState } from 'react';

// Night-sky illustration for the auth pages. On load it plays a short story: a chatbot greets,
// the user replies, a CUQ item gets answered and the score dial counts up. A glass card below
// rotates through accurate facts about the questionnaire.

const FACTS = [
  {
    text: '16 afirmações, escala de 1 a 5 e um único escore de 0 a 100.',
    source: 'Chatbot Usability Questionnaire · Holmes et al., 2019',
  },
  {
    text: 'Itens ímpares descrevem qualidades; os pares, problemas. O cálculo inverte os pares antes de somar.',
    source: 'Como o escore é calculado',
  },
  {
    text: 'Personalidade, acolhimento inicial, navegação, compreensão, respostas e tratamento de erros.',
    source: 'O que o CUQ mede',
  },
  {
    text: 'Em estudos comparativos, a ordem dos chatbots é contrabalançada entre os participantes.',
    source: 'Delineamento intra-sujeitos',
  },
];

// Deterministic star field.
const STARS = Array.from({ length: 60 }, (_, i) => ({
  x: (i * 137.5) % 600,
  y: (i * 89.3 + (i % 7) * 31) % 560,
  r: i % 9 === 0 ? 1.8 : i % 3 === 0 ? 1.1 : 0.7,
  o: 0.25 + ((i * 17) % 55) / 100,
  d: (i % 6) * 0.7,
}));

const SCORE = 79.7;
const R = 46;
const C = 2 * Math.PI * R; // 289.03

export function HeroArt() {
  const [fact, setFact] = useState(0);
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setShown(SCORE);
      return;
    }
    const rotate = setInterval(() => setFact((f) => (f + 1) % FACTS.length), 7000);
    // count the dial up in sync with its CSS sweep (starts at 2.6s, lasts 1.6s)
    let raf = 0;
    const start = performance.now() + 2600;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / 1600));
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(SCORE * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      clearInterval(rotate);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className="hero-art">
      <svg className="hero-svg" viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0.4" y2="1">
            <stop offset="0" stopColor="#070C24" />
            <stop offset="0.55" stopColor="#141646" />
            <stop offset="1" stopColor="#2C1636" />
          </linearGradient>
          <radialGradient id="glowWarm" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#FF8A5C" stopOpacity="0.6" />
            <stop offset="1" stopColor="#FF8A5C" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="glowCool" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#5B7CFF" stopOpacity="0.5" />
            <stop offset="1" stopColor="#5B7CFF" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FFD27A" />
            <stop offset="1" stopColor="#FF6B4A" />
          </linearGradient>
          <linearGradient id="card" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.16" />
            <stop offset="1" stopColor="#FFFFFF" stopOpacity="0.05" />
          </linearGradient>
          <linearGradient id="meteor" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="1" stopColor="#FFFFFF" stopOpacity="0.9" />
          </linearGradient>
        </defs>

        <rect width="600" height="800" fill="url(#sky)" />
        <circle className="breathe" cx="470" cy="580" r="320" fill="url(#glowWarm)" />
        <circle className="breathe b2" cx="110" cy="170" r="270" fill="url(#glowCool)" />
        {STARS.map((s, i) => (
          <circle key={i} className="twinkle" style={{ animationDelay: `${s.d}s` }} cx={s.x} cy={s.y} r={s.r} fill="#FFFFFF" opacity={s.o} />
        ))}
        <g className="meteor">
          <rect x="0" y="0" width="120" height="1.6" rx="0.8" fill="url(#meteor)" />
        </g>

        {/* hills */}
        <path d="M0 690 C 120 630, 230 660, 330 620 S 520 600, 600 640 L 600 800 L 0 800 Z" fill="#1A1440" />
        <path d="M0 735 C 140 700, 260 730, 380 700 S 540 690, 600 715 L 600 800 L 0 800 Z" fill="#100D2A" />
        {/* a lit window on the hill */}
        <rect x="150" y="652" width="16" height="12" rx="2" fill="#FFC66B" className="window" />

        {/* 1. bot greets: bubble with typing dots */}
        <g className="pop" style={{ animationDelay: '0.2s' }}>
          <g className="float">
            <rect x="60" y="180" width="220" height="78" rx="24" fill="url(#card)" stroke="#FFFFFF" strokeOpacity="0.28" />
            <path d="M84 256 l-12 20 24-15z" fill="#FFFFFF" fillOpacity="0.1" />
            <circle cx="98" cy="219" r="15" fill="#5B7CFF" />
            <circle cx="93" cy="217" r="2.2" fill="#070C24" />
            <circle cx="103" cy="217" r="2.2" fill="#070C24" />
            <path d="M93 224 q5 4 10 0" stroke="#070C24" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            <circle className="dot d1" cx="140" cy="219" r="6" fill="#FFFFFF" />
            <circle className="dot d2" cx="162" cy="219" r="6" fill="#FFFFFF" />
            <circle className="dot d3" cx="184" cy="219" r="6" fill="#FFFFFF" />
          </g>
        </g>

        {/* 2. user replies */}
        <g className="pop" style={{ animationDelay: '0.9s' }}>
          <g className="float f2">
            <rect x="300" y="110" width="230" height="64" rx="22" fill="#FF8A5C" />
            <path d="M504 172 l14 18-24-12z" fill="#FF8A5C" />
            <rect x="324" y="132" width="150" height="8" rx="4" fill="#2A1430" opacity="0.6" />
            <rect x="324" y="149" width="100" height="8" rx="4" fill="#2A1430" opacity="0.38" />
          </g>
        </g>

        {/* 3. a CUQ item is answered */}
        <g className="pop" style={{ animationDelay: '1.6s' }}>
          <g className="float f3">
            <rect x="120" y="320" width="360" height="150" rx="26" fill="url(#card)" stroke="#FFFFFF" strokeOpacity="0.28" />
            <text x="148" y="356" fill="#FFFFFF" fillOpacity="0.85" fontSize="15" fontFamily="var(--font-body)" fontWeight="600">
              O chatbot me entendeu bem.
            </text>
            <rect x="148" y="368" width="150" height="7" rx="3.5" fill="#FFFFFF" opacity="0.25" />
            {[0, 1, 2, 3, 4].map((i) => (
              <g key={i}>
                <circle cx={180 + i * 60} cy={424} r={18} fill="none" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="2" />
                <text x={180 + i * 60} y={429} textAnchor="middle" fill="#FFFFFF" fillOpacity="0.55" fontSize="13" fontFamily="var(--font-body)">
                  {i + 1}
                </text>
              </g>
            ))}
            <g className="pick">
              <circle cx={180 + 3 * 60} cy={424} r={18} fill="#FFC66B" />
              <path d={`M${171 + 3 * 60} 424 l6 6 11-12`} stroke="#2A1430" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </g>
        </g>

        {/* 4. the score dial counts up */}
        <g className="pop" style={{ animationDelay: '2.3s' }}>
          <g transform="translate(440 575)">
            <circle r="68" fill="#070C24" fillOpacity="0.6" stroke="#FFFFFF" strokeOpacity="0.22" />
            <circle r={R} fill="none" stroke="#FFFFFF" strokeOpacity="0.14" strokeWidth="10" />
            <circle
              className="sweep"
              r={R}
              fill="none"
              stroke="url(#ring)"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={`${C} ${C}`}
              strokeDashoffset={C * (1 - SCORE / 100)}
              transform="rotate(-90)"
            />
            <text y="8" textAnchor="middle" fill="#FFFFFF" fontSize="26" fontWeight="600" fontFamily="var(--font-display)">
              {shown.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
            </text>
            <text y="30" textAnchor="middle" fill="#FFFFFF" fillOpacity="0.6" fontSize="11" letterSpacing="2.5" fontFamily="var(--font-body)">
              CUQ
            </text>
          </g>
        </g>
      </svg>

      <div className="hero-fact" aria-live="polite">
        <p key={fact} className="hero-fact-text">
          “{FACTS[fact].text}”
        </p>
        <p className="hero-fact-source">{FACTS[fact].source}</p>
        <div className="hero-dots">
          {FACTS.map((_, i) => (
            <button key={i} type="button" aria-label={`Mostrar fato ${i + 1}`} aria-current={i === fact} onClick={() => setFact(i)} />
          ))}
        </div>
      </div>
    </div>
  );
}
