import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowUpRight, ArrowRight, ArrowLeft, Check, X, Plus, Clock3, Leaf, CircleHelp, LoaderCircle, RotateCcw } from 'lucide-react';

type Answers = { Age: string; Gender: string; Country: string; Academic_Level: string; Most_Used_Platform: string; Purpose_Of_Use: string; Avg_Daily_Usage_Hours: string; Daily_Unlocks: string; Study_Hours: string; Physical_Activity_Hours: string; Sleep_Hours_Per_Night: string; Stress_Level: string };
const empty: Answers = { Age: '', Gender: '', Country: '', Academic_Level: '', Most_Used_Platform: '', Purpose_Of_Use: '', Avg_Daily_Usage_Hours: '', Daily_Unlocks: '', Study_Hours: '', Physical_Activity_Hours: '', Sleep_Hours_Per_Night: '', Stress_Level: '' };
const steps = [{ name: 'About you', detail: 'A little context', title: 'Let’s start with you.', description: 'A few details to make your check-in more personal.' }, { name: 'Your digital day', detail: 'Your online habits', title: 'Your day, online.', description: 'Think about a typical day over the past week.' }, { name: 'Your daily rhythm', detail: 'Rest, movement & mood', title: 'Make room for how you feel.', description: 'There are no right answers. Go with what feels true.' }];
const numeric: (keyof Answers)[] = ['Age', 'Avg_Daily_Usage_Hours', 'Daily_Unlocks', 'Study_Hours', 'Physical_Activity_Hours', 'Sleep_Hours_Per_Night'];

function Mark() { return <svg viewBox="0 0 36 36" fill="none" aria-hidden="true"><path d="M6 23c0-12 24-12 24 0M11 16c0-7 14-7 14 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>; }

function getScoreTone(score: number) {
  if (score < 4.5) return { color: '#ff5a4e', track: 'rgba(255, 90, 78, 0.18)', label: 'Low range' };
  if (score < 6.5) return { color: '#ffb340', track: 'rgba(255, 179, 64, 0.18)', label: 'Moderate range' };
  if (score < 8.0) return { color: '#6fd195', track: 'rgba(111, 209, 149, 0.18)', label: 'Balanced range' };
  return { color: '#4cd97b', track: 'rgba(76, 217, 123, 0.18)', label: 'High range' };
}

function ScoreGauge({ score }: { score: number }) {
  const [animated, setAnimated] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setAnimated(true));
    return () => cancelAnimationFrame(id);
  }, [score]);
  const clamped = Math.max(0, Math.min(10, score));
  const ratio = animated ? clamped / 10 : 0;
  const tone = getScoreTone(clamped);
  const cx = 130;
  const cy = 126;
  const r = 94;
  const startDeg = -200;
  const sweepDeg = 220;
  const polar = (deg: number, radius = r) => {
    const rad = (deg * Math.PI) / 180;
    return [cx + radius * Math.cos(rad), cy + radius * Math.sin(rad)] as const;
  };
  const [sx, sy] = polar(startDeg);
  const [ex, ey] = polar(startDeg + sweepDeg);
  const arcPath = `M ${sx.toFixed(2)} ${sy.toFixed(2)} A ${r} ${r} 0 1 1 ${ex.toFixed(2)} ${ey.toFixed(2)}`;
  const arcLength = (r * sweepDeg * Math.PI) / 180;
  const dashOffset = arcLength * (1 - ratio);
  const needleDeg = -110 + ratio * sweepDeg;
  const ticks = Array.from({ length: 21 }, (_, i) => {
    const deg = startDeg + (i / 20) * sweepDeg;
    const major = i % 5 === 0;
    const [x1, y1] = polar(deg, r - (major ? 14 : 10));
    const [x2, y2] = polar(deg, r - 4);
    const active = i / 20 <= ratio + 0.001;
    return { x1, y1, x2, y2, major, active, i };
  });
  return (
    <div className="score" style={{ '--score-color': tone.color, '--score-glow': tone.track } as React.CSSProperties}>
      <div className="gauge-wrap">
        <svg className="gauge" viewBox="0 0 260 172" aria-hidden="true">
          {ticks.map(t => (
            <line
              key={t.i}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={t.active ? tone.color : 'rgba(255, 255, 255, 0.18)'}
              strokeWidth={t.major ? 2 : 1.25}
              strokeLinecap="round"
            />
          ))}
          <path d={arcPath} fill="none" stroke="rgba(255, 255, 255, 0.1)" strokeWidth="10" strokeLinecap="round" />
          <path
            className="gauge-progress"
            d={arcPath}
            fill="none"
            stroke={tone.color}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={arcLength}
            strokeDashoffset={dashOffset}
          />
          <g className="gauge-needle" style={{ transform: `rotate(${needleDeg}deg)` }}>
            <line x1={cx} y1={cy - r + 14} x2={cx} y2={cy - r - 2} stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
            <circle cx={cx} cy={cy - r} r="5.5" fill={tone.color} stroke="#ffffff" strokeWidth="2.5" />
          </g>
          <text x={sx - 4} y={sy + 22} className="gauge-bound" textAnchor="middle">0</text>
          <text x={ex + 4} y={ey + 22} className="gauge-bound" textAnchor="middle">10</text>
        </svg>
        <div className="score-readout">
          <span className="score-value">{score.toFixed(2)}</span>
          <span className="score-scale">out of 10</span>
        </div>
      </div>
      <div className="score-meta">
        <span className="score-pill">{tone.label}</span>
        <small>Estimated mental health score</small>
      </div>
    </div>
  );
}


export default function App() {
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<'forward' | 'backward'>('forward');
  const [answers, setAnswers] = useState<Answers>({ ...empty });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof Answers, string>>>({});
  const [result, setResult] = useState<number | null>(null);
  const [info, setInfo] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const scrollBar = useRef<HTMLDivElement>(null);
  const dragState = useRef<{ active: boolean; startY: number; lastY: number; lastTime: number; velocityY: number }>({ active: false, startY: 0, lastY: 0, lastTime: 0, velocityY: 0 });
  const previousView = useRef({ step, result });
  const controller = useRef<AbortController | null>(null);
  useEffect(() => {
    const keyboard = () => { document.documentElement.dataset.input = 'keyboard'; };
    const pointer = () => { document.documentElement.dataset.input = 'pointer'; };
    window.addEventListener('keydown', keyboard, true);
    window.addEventListener('pointerdown', pointer, true);
    return () => { window.removeEventListener('keydown', keyboard, true); window.removeEventListener('pointerdown', pointer, true); };
  }, []);
  useEffect(() => {
    if (previousView.current.step === step && previousView.current.result === result) return;
    previousView.current = { step, result };
    heading.current?.focus({ preventScroll: true });
    const panel = heading.current?.closest('.form-panel');
    if (panel && (panel.getBoundingClientRect().top < 0 || panel.getBoundingClientRect().top > window.innerHeight * .65)) {
      panel.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.input === 'keyboard' ? 'instant' : 'smooth', block: 'start' });
    }
  }, [step, result]);
  function goToStep(next: number) {
    setDirection(next < step ? 'backward' : 'forward');
    setStep(next);
    setError('');
  }
  useEffect(() => {
    if (!info) { dialog.current?.close(); return; }
    dialog.current?.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previousOverflow; };
  }, [info]);
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    const bar = scrollBar.current;
    let raf = 0;
    const updateProgress = () => {
      raf = 0;
      if (!bar) return;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.style.transform = `scaleX(${progress})`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(updateProgress);
    };
    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    const targets = Array.from(document.querySelectorAll<HTMLElement>('.reveal-on-scroll'));
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !('IntersectionObserver' in window)) {
      targets.forEach(el => el.classList.add('is-visible'));
    } else {
      const observer = new IntersectionObserver(
        entries => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08, rootMargin: '0px 0px -32px 0px' }
      );
      targets.forEach(el => {
        if (el.getBoundingClientRect().top < window.innerHeight * 0.92) el.classList.add('is-visible');
        else observer.observe(el);
      });
      return () => {
        if (raf) cancelAnimationFrame(raf);
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onScroll);
        observer.disconnect();
      };
    }
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);
  function update(key: keyof Answers, value: string) { setAnswers(a => ({ ...a, [key]: value })); setError(''); setFieldErrors(errors => ({ ...errors, [key]: undefined })); }
  function validateField(key: keyof Answers, input: HTMLInputElement | HTMLSelectElement) {
    setFieldErrors(errors => ({ ...errors, [key]: input.validationMessage || undefined }));
  }
  function fieldError(key: keyof Answers) { return fieldErrors[key] ? <small className="field-error" id={`${key}-error`}>{fieldErrors[key]}</small> : null; }
  function select(key: keyof Answers, label: string, options: string[], hint?: string) { return <label className="field"><span>{label}</span><select aria-label={label} aria-invalid={Boolean(fieldErrors[key])} aria-describedby={fieldErrors[key] ? `${key}-error` : undefined} onBlur={e => validateField(key, e.currentTarget)} onInvalid={e => validateField(key, e.currentTarget)} required value={answers[key]} onChange={e => update(key, e.target.value)}><option value="" disabled>Select {label.toLowerCase()}</option>{options.map(o => <option key={o}>{o}</option>)}</select>{fieldError(key)}{hint && <small>{hint}</small>}</label>; }
  function number(key: keyof Answers, label: string, placeholder: string, max: number, unit?: string, min = 0) { return <label className="field"><span>{label}</span><div className="number-wrap"><input aria-label={label} aria-invalid={Boolean(fieldErrors[key])} aria-describedby={[unit ? `${key}-unit` : null, fieldErrors[key] ? `${key}-error` : null].filter(Boolean).join(" ") || undefined} onBlur={e => validateField(key, e.currentTarget)} onInvalid={e => validateField(key, e.currentTarget)} type="number" required inputMode={key === 'Age' || key === 'Daily_Unlocks' ? 'numeric' : 'decimal'} min={min} max={max} step={key === 'Age' || key === 'Daily_Unlocks' ? 1 : 0.1} placeholder={placeholder} value={answers[key]} onChange={e => update(key, e.target.value)}/>{unit && <span className="unit" id={`${key}-unit`}>{unit}</span>}</div>{fieldError(key)}</label>; }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (step < 2) { goToStep(step + 1); return; }
    setBusy(true); setError('');
    controller.current = new AbortController();
    const timeout = window.setTimeout(() => controller.current?.abort(), 30000);
    try {
      const payload = Object.fromEntries(Object.entries(answers).map(([key, value]) => [key, numeric.includes(key as keyof Answers) ? Number(value) : value]));
      const base = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');
      const response = await fetch(`${base}/predict`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: controller.current.signal });
      if (!response.ok) throw new Error(response.status === 422 ? 'Some answers could not be accepted. Please go back and check your entries.' : 'We couldn’t complete your check-in. Please try again in a moment.');
      const data = await response.json();
      if (typeof data.prediction !== 'number' || !Number.isFinite(data.prediction)) throw new Error('The result could not be read. Please try again.');
      setResult(data.prediction);
    } catch (err) { setError(err instanceof Error && err.name === 'AbortError' ? 'This is taking longer than expected. Please try again.' : err instanceof TypeError ? 'We couldn’t connect. Check your connection and make sure the prediction service is running.' : err instanceof Error ? err.message : 'Something went wrong. Please try again.'); }
    finally { clearTimeout(timeout); setBusy(false); }
  }
  function reset() { setAnswers({ ...empty }); setFieldErrors({}); setDirection('backward'); setStep(0); setResult(null); setError(''); }
  function onDialogPointerDown(e: React.PointerEvent<HTMLDialogElement>) {
    const target = e.target as HTMLElement;
    if (target.closest('button, a, input, select')) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (e.clientY - rect.top > 56) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.style.transition = 'none';
    dragState.current = { active: true, startY: e.clientY, lastY: e.clientY, lastTime: performance.now(), velocityY: 0 };
  }
  function onDialogPointerMove(e: React.PointerEvent<HTMLDialogElement>) {
    if (!dragState.current.active) return;
    const now = performance.now();
    const dt = Math.max(1, now - dragState.current.lastTime);
    dragState.current.velocityY = ((e.clientY - dragState.current.lastY) / dt) * 1000;
    dragState.current.lastY = e.clientY;
    dragState.current.lastTime = now;
    const dy = e.clientY - dragState.current.startY;
    const offset = dy < 0 ? (dy * 160 * 0.35) / (160 + 0.35 * Math.abs(dy)) : dy;
    e.currentTarget.style.transform = `translateY(${offset}px)`;
  }
  function onDialogPointerUp(e: React.PointerEvent<HTMLDialogElement>) {
    if (!dragState.current.active) return;
    dragState.current.active = false;
    const el = e.currentTarget;
    if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    const dy = e.clientY - dragState.current.startY;
    const v = dragState.current.velocityY;
    el.style.transition = '';
    if (dy > 90 || v > 500) {
      el.style.transform = '';
      setInfo(false);
    } else {
      el.style.transform = '';
    }
  }
  const faqs = [ ['What does this check-in measure?', 'It uses your daily habits, social media use, and self-reported stress to estimate a mental health score from a trained model. It cannot explain everything about how you feel.'], ['Is this a mental health diagnosis?', 'No. This is an experimental estimate, not a clinical assessment or diagnosis. Speak with a qualified professional if you have concerns about your mental health.'], ['What happens to my answers?', 'Your answers are sent to the prediction service to calculate your result. This interface keeps them in memory only; refreshing or closing this page clears them.'] ];
  return <>
    <div ref={scrollBar} className="scroll-progress" aria-hidden="true" />
    <a className="skip-link" href="#check-in">Skip to check-in</a>
    <header className="site-header"><div className="header-inner"><a className="brand" href="#" aria-label="Still home"><Mark/><span>still<span className="brand-dot">.</span></span></a><nav aria-label="Main navigation"><a className="nav-link" href="#how-it-works">How it works <ArrowUpRight size={14}/></a><button className="about-button" aria-label="About this check-in" onClick={() => setInfo(true)}><CircleHelp size={16}/><span>About this check-in</span></button></nav></div></header>
    <main>
      <section className="intro"><div className="intro-heading"><h1>Check in on your daily habits.<br/><span>See how they add up.</span></h1></div><div className="intro-copy"><p>Answer 12 questions about screen time, sleep, study, and stress to get an estimated score from our trained model.</p><div className="intro-meta"><span><Clock3 size={14}/> About 2 minutes</span><i/><span>No account required</span></div></div></section>
      <section id="check-in" className="check-in" aria-label="Wellbeing check-in">
        <aside className="sidebar"><div className="sidebar-heading"><span className="section-label">DAILY CHECK-IN</span><h2>Three short steps.<br/><span>Twelve inputs.</span></h2></div><div className="sidebar-steps"><span className="section-label">PROGRESS</span><ol className="steps">{steps.map((s, i) => <li key={s.name} className={`${step === i && result === null ? 'active' : ''} ${step > i || result !== null ? 'complete' : ''}`} aria-current={step === i && result === null ? 'step' : undefined}><button type="button" className="step-link" disabled={busy || i > step || result !== null} onClick={() => goToStep(i)} aria-label={`Step ${i + 1}: ${s.name}`}><span className="step-circle">{step > i || result !== null ? <Check size={14}/> : `0${i + 1}`}</span><div><span>{s.name}</span><small>{s.detail}</small></div></button></li>)}</ol></div><div className="aside-note"><Leaf size={15}/><span>Estimate only, not a diagnosis.</span></div></aside>
        <div className="form-panel">
          {result === null ? <form onSubmit={submit} aria-busy={busy}><div className={`form-content ${direction}`} key={step}><div className="step-meta"><span>STEP 0{step + 1} OF 03</span><div className="progress" role="progressbar" aria-label="Check-in progress" aria-valuemin={1} aria-valuemax={3} aria-valuenow={step + 1} aria-valuetext={`Step ${step + 1} of 3: ${steps[step].name}`}>{steps.map((_, i) => <span key={i} className={i <= step ? 'filled' : ''}/>)}</div></div><h2 ref={heading} tabIndex={-1}>{steps[step].title}</h2><p className="form-description">{steps[step].description}</p><fieldset disabled={busy} className="fields"><legend className="sr-only">{steps[step].name}</legend>
          {step === 0 && <>{number('Age', 'Age', 'Your age', 100, 'years', 10)}{select('Gender', 'Gender', ['Male', 'Female'])}<label className="field"><span>Country</span><input aria-label="Country" aria-invalid={Boolean(fieldErrors.Country)} aria-describedby={fieldErrors.Country ? "Country-error" : undefined} onInvalid={e => validateField("Country", e.currentTarget)} required maxLength={100} autoComplete="country-name" placeholder="e.g. India" value={answers.Country} onChange={e => update('Country', e.target.value)} onBlur={e => { const input = e.currentTarget; input.value = input.value.trim(); update('Country', input.value); validateField('Country', input); }} list="countries"/><datalist id="countries">{['India', 'USA', 'Canada', 'Australia', 'UK', 'Germany', 'Mexico', 'Turkey', 'France', 'Other'].map(c => <option key={c} value={c}/>)}</datalist>{fieldError("Country")}</label>{select('Academic_Level', 'Academic level', ['High School', 'Undergraduate', 'Graduate'])}<div className="field-note"><CircleHelp size={15}/><span>Use the options supported by the model. All fields are required.</span></div></>}
          {step === 1 && <>{select('Most_Used_Platform', 'Most-used platform', ['Facebook', 'LinkedIn', 'Instagram', 'Snapchat', 'Twitter', 'YouTube', 'TikTok', 'LINE', 'KakaoTalk', 'VKontakte', 'WhatsApp', 'WeChat'])}{select('Purpose_Of_Use', 'Main reason for using it', ['Networking', 'Education', 'Entertainment', 'News'])}{number('Avg_Daily_Usage_Hours', 'Daily social media time', 'e.g. 3', 24, 'hours')}{number('Daily_Unlocks', 'Daily phone unlocks', 'e.g. 40', 10000, 'times')}<div className="field-note"><CircleHelp size={15}/><span>Your phone’s screen time settings can help. An estimate is fine.</span></div></>}
          {step === 2 && <>{number('Sleep_Hours_Per_Night', 'Sleep per night', 'e.g. 7.5', 24, 'hours')}{number('Study_Hours', 'Daily study time', 'e.g. 4', 24, 'hours')}{number('Physical_Activity_Hours', 'Daily physical activity', 'e.g. 0.5', 24, 'hours')}{select('Stress_Level', 'Recent stress level', ['Low', 'Medium', 'High', 'Very High'])}<div className="field-note"><Leaf size={15}/><span>Estimates reflect a typical day over the past week.</span></div></>}
          </fieldset></div>{error && <p className="error-message" role="alert">{error}</p>}<div className="form-footer">{step > 0 ? <button type="button" className="back-button" disabled={busy} onClick={() => goToStep(step - 1)}><ArrowLeft size={16}/> Back</button> : <span className="required-note">All fields are required</span>}<button className="primary-button" type="submit" disabled={busy}>{busy ? <>Calculating score <LoaderCircle className="spinner" size={17}/></> : <>{step === 2 ? 'See my result' : 'Continue'}<ArrowRight size={17}/></>}</button></div><p className="form-caption">{step === 2 ? 'An estimate from the model, not a clinical assessment.' : 'Your answers stay in memory while you move between steps.'}</p></form> : <div className="result-panel"><span className="eyebrow"><Check size={14}/> CHECK-IN COMPLETE</span><h2 ref={heading} tabIndex={-1}>Your check-in result.</h2><p className="form-description">Estimated score based on the 12 inputs you entered.</p><ScoreGauge score={result} /><p className="result-note">This estimate is generated by a Random Forest model trained on student survey data. It is not a medical diagnosis.</p><div className="result-summary"><div><strong>{answers.Sleep_Hours_Per_Night}h</strong><span>Sleep / night</span></div><div><strong>{answers.Avg_Daily_Usage_Hours}h</strong><span>Social media / day</span></div><div><strong>{answers.Stress_Level}</strong><span>Reported stress</span></div></div><button className="primary-button" onClick={reset}>Start a new check-in <RotateCcw size={16}/></button><button className="text-button" onClick={() => setResult(null)}>Review my answers</button></div>}
        </div>
      </section>
      <section className="how-section reveal-on-scroll" id="how-it-works"><div><span className="section-label">HOW IT WORKS</span><h2>What the model uses.<br/>And what it doesn’t.</h2><p>Trained on 5,000 student records linking screen habits, sleep, study, and self-reported stress.</p></div><div className="faq-list">{faqs.map(([question, answer], i) => <div className="faq" key={question}><h3><button aria-expanded={openFaq === i} aria-controls={`faq-${i}`} onClick={() => setOpenFaq(openFaq === i ? null : i)}>{question}<Plus size={17}/></button></h3><div className={`faq-answer ${openFaq === i ? 'is-open' : ''}`} id={`faq-${i}`} inert={openFaq !== i}><div><p>{answer}</p></div></div></div>)}</div></section>
    </main><footer className="site-footer reveal-on-scroll"><div className="footer-inner"><a className="brand footer-brand" href="#"><Mark/><span>still.</span></a><span>Student habit &amp; wellbeing estimator.</span><span>Not a clinical tool.</span></div></footer>
    <dialog ref={dialog} onCancel={() => setInfo(false)} onPointerDown={onDialogPointerDown} onPointerMove={onDialogPointerMove} onPointerUp={onDialogPointerUp} onPointerCancel={onDialogPointerUp} onClick={e => { const rect = e.currentTarget.getBoundingClientRect(); if (e.target === e.currentTarget && (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom)) setInfo(false); }} aria-labelledby="about-title"><div className="dialog-grabber" aria-hidden="true"/><button className="close-button" aria-label="Close" onClick={() => setInfo(false)}><X size={20}/></button><span className="section-label">ABOUT THIS CHECK-IN</span><h2 id="about-title">How your estimate<br/>is calculated.</h2><p>Still sends your 12 answers to a FastAPI endpoint running a scikit-learn Random Forest pipeline trained on 5,000 student records.</p><p>The model weighs demographics, social media usage, sleep, study, physical activity, and self-reported stress. Nothing is stored in browser storage, and the result is not a clinical diagnosis.</p><button className="primary-button" onClick={() => setInfo(false)}>Got it <Check size={16}/></button></dialog>
  </>;
}
