/** Wide message fragments with visual cues for each page's main actions. */
export default function QuickGuideIllustration({ variant }: { variant: 'run' | 'developer' | 'edit' }) {
  return <svg className="quick-guide-illustration" viewBox="0 0 560 110" fill="none" aria-hidden="true" focusable="false">
    {variant === 'run' ? <>
      <rect x="24" y="16" width="58" height="58" rx="18" fill="#E3D4EB" />
      <path d="m47 31 22 14-22 14V31Z" fill="#63316B" />
      <path d="M94 44h28m-7-7 7 7-7 7" stroke="#A17BAE" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="141" y="-25" width="177" height="86" rx="20" stroke="#B99AC8" strokeWidth="3.5" />
      <path d="M162 18h99M162 33h68" stroke="#B99AC8" strokeWidth="6" strokeLinecap="round" />
      <path d="m273 17 28-12-9 30-7-11-12-7Zm12 7 10-12" stroke="#007A5A" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M324 39c32 0 9 36 43 36" stroke="#A17BAE" strokeWidth="2.5" strokeDasharray="3 6" strokeLinecap="round" />
      <rect x="370" y="41" width="167" height="84" rx="20" stroke="#CDB6D7" strokeWidth="3.5" />
      <path d="M393 66h112M393 82h78" stroke="#B99AC8" strokeWidth="6" strokeLinecap="round" />
      <circle cx="522" cy="42" r="15" fill="#007A5A" /><path d="m515 42 5 5 9-10" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M123 92h47M184 92h47M245 92h47M306 92h28" strokeWidth="6" stroke="#D8C5E1" strokeLinecap="round" />
      <path d="M123 92h47M184 92h47" strokeWidth="6" stroke="#007A5A" strokeLinecap="round" />
      <circle cx="252" cy="92" r="5" fill="#63316B" />
      <g fill="#007A5A"><circle cx="414" cy="15" r="3.5" /><circle cx="428" cy="15" r="3.5" /><circle cx="442" cy="15" r="3.5" /></g>
    </> : variant === 'developer' ? <>
      <rect x="24" y="-24" width="173" height="85" rx="20" stroke="#B99AC8" strokeWidth="3.5" />
      <path d="m65 14-15 12 15 12m39-24 15 12-15 12M88 9 77 43" stroke="#63316B" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M136 19h38M136 34h26" stroke="#CDB6D7" strokeWidth="5" strokeLinecap="round" />
      <path d="M202 30h39c18 0 9 43 30 43h20" stroke="#A17BAE" strokeWidth="2.5" strokeDasharray="3 6" strokeLinecap="round" />
      <rect x="288" y="42" width="171" height="84" rx="20" stroke="#CDB6D7" strokeWidth="3.5" />
      <path d="m307 61 7 6-7 6M322 73h20" stroke="#63316B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M353 65h80M307 90h78M399 90h29" stroke="#B99AC8" strokeWidth="5" strokeLinecap="round" />
      <rect x="414" y="-33" width="124" height="70" rx="18" stroke="#B99AC8" strokeWidth="3.5" />
      <path d="M435 15h23l7-10 10 21 8-11h35" stroke="#007A5A" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="236" cy="31" r="5" fill="#007A5A" /><circle cx="492" cy="79" r="16" stroke="#95C6B1" strokeWidth="2.5" /><circle cx="492" cy="79" r="6" fill="#007A5A" />
      <g fill="#A17BAE"><circle cx="58" cy="88" r="3" /><circle cx="73" cy="88" r="3" /><circle cx="88" cy="88" r="3" /></g>
      <path d="M110 88h55M180 88h29" stroke="#CDB6D7" strokeWidth="5" strokeLinecap="round" />
    </> : <>
      <rect x="25" y="-23" width="174" height="84" rx="20" stroke="#B99AC8" strokeWidth="3.5" />
      {[18,28,38].map(y => <g key={y}><circle cx="43" cy={y} r="2" fill="#63316B" /><circle cx="51" cy={y} r="2" fill="#63316B" /></g>)}
      <path d="M68 20h106M68 35h74" stroke="#B99AC8" strokeWidth="6" strokeLinecap="round" />
      <path d="M13 17v37m-5-32 5-5 5 5M8 49l5 5 5-5" stroke="#007A5A" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="225" y="37" width="174" height="94" rx="20" stroke="#CDB6D7" strokeWidth="3.5" transform="rotate(-3 312 84)" />
      <path d="M248 65h106M248 81h71" stroke="#B99AC8" strokeWidth="6" strokeLinecap="round" />
      <path d="M326 73v18m-4-18h8m-8 18h8" stroke="#63316B" strokeWidth="2" strokeLinecap="round" />
      <g transform="rotate(38 385 35)"><rect x="379" y="5" width="13" height="47" rx="4" fill="#007A5A" /><path d="m379 50 6.5 13 6.5-13" fill="#BBDCCD" /><path d="m383 59 2.5 4 2.5-4" fill="#63316B" /><path d="M379 16h13" stroke="#72B79D" strokeWidth="3" /></g>
      <rect x="438" y="-22" width="102" height="73" rx="18" stroke="#B99AC8" strokeWidth="3.5" />
      <path d="M455 13h64M455 28h41" stroke="#CDB6D7" strokeWidth="5" strokeLinecap="round" />
      <circle cx="489" cy="79" r="20" fill="#DCEFE5" /><path d="m478 79 7 7 15-15" stroke="#007A5A" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M124 84c-12-10-29-4-29 9m-1-11 1 11 11-2" stroke="#A17BAE" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <g fill="#A17BAE"><circle cx="168" cy="85" r="3" /><circle cx="181" cy="85" r="3" /><circle cx="194" cy="85" r="3" /></g>
    </>}
  </svg>;
}
