type GuideStep = 'choose' | 'preview' | 'advance' | 'edit' | 'arrange' | 'save';

/** Small decorative scenes that give each guide step its own visual cue. */
export default function QuickGuideStepIllustration({ step }: { step: GuideStep }) {
  return <svg className="quick-guide-step-art" viewBox="0 0 144 88" fill="none" aria-hidden="true" focusable="false">
    <ellipse cx="72" cy="46" rx="64" ry="35" fill="#F3EDF7" />
    <circle cx="128" cy="21" r="3" fill="#CDB6D7" />
    <path d="M15 62v6m-3-3h6" stroke="#B79AC5" strokeWidth="2" strokeLinecap="round" />
    {step === 'choose' && <>
      <rect x="24" y="16" width="84" height="51" rx="8" transform="rotate(-6 24 16)" fill="#E3D4EB" />
      <rect x="33" y="24" width="87" height="50" rx="8" fill="white" stroke="#CDB6D7" />
      <rect x="42" y="34" width="20" height="20" rx="6" fill="#63316B" />
      <path d="M69 37h37M69 45h25M43 63h51" stroke="#CDB6D7" strokeWidth="3" strokeLinecap="round" />
      <circle cx="113" cy="66" r="11" fill="#007A5A" /><path d="m108 66 3 3 6-6" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </>}
    {step === 'preview' && <>
      <rect x="20" y="19" width="104" height="55" rx="8" fill="white" stroke="#CDB6D7" />
      <path d="M20 31h104M62 32v42" stroke="#E3D4EB" />
      <path d="M28 25h20" stroke="#A17BAE" strokeWidth="3" strokeLinecap="round" />
      <rect x="28" y="40" width="26" height="6" rx="3" fill="#E3D4EB" /><rect x="28" y="52" width="22" height="6" rx="3" fill="#E3D4EB" />
      <rect x="71" y="40" width="12" height="12" rx="4" fill="#63316B" /><path d="M89 44h24M89 50h17" stroke="#CDB6D7" strokeWidth="3" strokeLinecap="round" />
      <path d="M78 60h30" stroke="#BBDCCD" strokeWidth="4" strokeLinecap="round" />
      <rect x="98" y="12" width="30" height="16" rx="8" fill="#007A5A" /><circle cx="120" cy="20" r="5" fill="white" />
    </>}
    {step === 'advance' && <>
      <rect x="32" y="18" width="80" height="35" rx="8" fill="white" stroke="#CDB6D7" />
      <rect x="41" y="27" width="16" height="16" rx="5" fill="#E3D4EB" /><path d="M65 31h36M65 39h23" stroke="#CDB6D7" strokeWidth="3" strokeLinecap="round" />
      <rect x="24" y="54" width="98" height="22" rx="8" fill="#63316B" />
      <path d="M34 65h17m5 0h8" stroke="#CDB6D7" strokeWidth="3" strokeLinecap="round" />
      <rect x="78" y="58" width="37" height="14" rx="5" fill="#007A5A" /><path d="m93 61 7 4-7 4v-8Z" fill="white" />
      <path d="M119 39v10m-4-4 4 4 4-4" stroke="#007A5A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </>}
    {step === 'edit' && <>
      <rect x="25" y="21" width="88" height="49" rx="8" fill="white" stroke="#CDB6D7" />
      <rect x="35" y="31" width="17" height="17" rx="5" fill="#63316B" />
      <path d="M60 35h40M60 43h28M36 58h54" stroke="#CDB6D7" strokeWidth="3" strokeLinecap="round" />
      <g transform="rotate(35 108 43)"><rect x="102" y="15" width="12" height="45" rx="4" fill="#007A5A" /><path d="m102 58 6 12 6-12" fill="#BBDCCD" /><path d="m106 66 2 4 2-4" fill="#63316B" /><path d="M102 26h12" stroke="#72B79D" strokeWidth="3" /></g>
    </>}
    {step === 'arrange' && <>
      <rect x="35" y="13" width="79" height="18" rx="5" fill="#E3D4EB" />
      <rect x="29" y="36" width="85" height="23" rx="6" fill="white" stroke="#A17BAE" transform="rotate(-4 29 36)" />
      <path d="M49 44h51M49 51h36" stroke="#CDB6D7" strokeWidth="3" strokeLinecap="round" />
      {[43,48].map(y => <g key={y}><circle cx="37" cy={y} r="1" fill="#63316B" /><circle cx="41" cy={y} r="1" fill="#63316B" /></g>)}
      <rect x="35" y="65" width="79" height="12" rx="5" fill="#E3D4EB" />
      <path d="M22 26v34m-4-30 4-4 4 4m-8 26 4 4 4-4" stroke="#007A5A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M38 60h72" stroke="#007A5A" strokeWidth="2" strokeLinecap="round" strokeDasharray="3 4" />
    </>}
    {step === 'save' && <>
      <rect x="32" y="14" width="61" height="61" rx="9" fill="white" stroke="#CDB6D7" />
      <rect x="43" y="25" width="16" height="16" rx="5" fill="#E3D4EB" /><path d="M44 51h36M44 60h25" stroke="#CDB6D7" strokeWidth="3" strokeLinecap="round" />
      <path d="M67 29h15M67 37h11" stroke="#CDB6D7" strokeWidth="3" strokeLinecap="round" />
      <circle cx="102" cy="57" r="22" fill="#DCEFE5" /><circle cx="102" cy="57" r="16" fill="#007A5A" />
      <path d="m94 57 5 5 11-11" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M111 15v8m-4-4h8" stroke="#A17BAE" strokeWidth="2" strokeLinecap="round" />
    </>}
  </svg>;
}
