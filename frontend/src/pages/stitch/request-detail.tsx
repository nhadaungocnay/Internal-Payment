import React from 'react';

export default function RequestDetail() {
  return (
    <>
      
{/*  Sidebar  */}
<aside className="fixed left-0 top-0 h-full flex flex-col z-40 bg-surface-container dark:bg-surface-container h-screen w-sidebar-width rounded-r-xl backdrop-blur-md border-r border-white/10 shadow-2xl">
<div className="p-6 flex items-center gap-3">
<div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
<span className="material-symbols-outlined text-on-primary">account_balance</span>
</div>
<div>
<h1 className="text-body-lg font-headline-md text-on-surface">FinOps Core</h1>
<p className="text-[10px] uppercase tracking-widest text-on-surface-variant font-bold">Enterprise Finance</p>
</div>
</div>
<nav className="flex-1 mt-6 px-2 space-y-1">
<a className="text-on-surface-variant hover:text-on-surface px-4 py-3 flex items-center gap-3 hover:bg-white/5 transition-all duration-300 rounded-lg group" href="#">
<span className="material-symbols-outlined text-primary group-hover:translate-x-1 transition-transform">dashboard</span>
<span className="font-label-md text-label-md">My Portal</span>
</a>
<a className="bg-white/10 text-primary border-l-4 border-primary px-4 py-3 flex items-center gap-3 transition-all duration-300 rounded-r-lg group" href="#">
<span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">rule</span>
<span className="font-label-md text-label-md">Approvals</span>
</a>
<a className="text-on-surface-variant hover:text-on-surface px-4 py-3 flex items-center gap-3 hover:bg-white/5 transition-all duration-300 rounded-lg group" href="#">
<span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">account_balance_wallet</span>
<span className="font-label-md text-label-md">Budget Dashboard</span>
</a>
<a className="text-on-surface-variant hover:text-on-surface px-4 py-3 flex items-center gap-3 hover:bg-white/5 transition-all duration-300 rounded-lg group" href="#">
<span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">settings</span>
<span className="font-label-md text-label-md">Settings</span>
</a>
</nav>
<div className="p-4 space-y-1 mt-auto border-t border-white/5">
<a className="text-on-surface-variant hover:text-on-surface px-4 py-3 flex items-center gap-3 hover:bg-white/5 transition-all duration-300 rounded-lg group" href="#">
<span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">help</span>
<span className="font-label-md text-label-md">Help Center</span>
</a>
<a className="text-on-surface-variant hover:text-on-surface px-4 py-3 flex items-center gap-3 hover:bg-white/5 transition-all duration-300 rounded-lg group" href="#">
<span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">logout</span>
<span className="font-label-md text-label-md">Logout</span>
</a>
</div>
</aside>
{/*  Main Content Area  */}
<main className="ml-[260px] min-h-screen pb-32">
{/*  Top Bar  */}
<header className="sticky top-0 z-50 flex justify-between items-center w-full px-section-padding h-16 bg-surface-glass backdrop-blur-md border-b border-white/10 shadow-sm">
<div className="flex items-center gap-4">
<span className="text-headline-md font-headline-md font-bold text-primary">FinOps ERP</span>
<div className="h-6 w-px bg-white/10 mx-2"></div>
<div className="flex items-center gap-2 text-on-surface-variant font-medium">
<span className="material-symbols-outlined text-primary">description</span>
<span className="font-label-md text-label-md">Approvals / Request Details</span>
</div>
</div>
<div className="flex items-center gap-6">
<div className="flex items-center gap-4 text-on-surface-variant">
<button className="p-2 rounded-full hover:bg-white/5 transition-colors duration-200 active:scale-90">
<span className="material-symbols-outlined">notifications</span>
</button>
<button className="p-2 rounded-full hover:bg-white/5 transition-colors duration-200 active:scale-90">
<span className="material-symbols-outlined">apps</span>
</button>
</div>
<div className="flex items-center gap-3 pl-4 border-l border-white/10">
<div className="text-right">
<p className="font-label-md text-label-md text-on-surface">Alex Thompson</p>
<p className="text-[10px] text-on-surface-variant">Finance Director</p>
</div>
<img alt="User profile" className="w-8 h-8 rounded-full border border-primary/30" data-alt="A professional headshot of a middle-aged male executive with a confident smile, wearing a sharp charcoal grey suit and a white shirt. The background is a blurred high-end modern office with subtle blue and purple lighting accents that match the premium dark mode aesthetic. The photography style is clean, sharp, and uses shallow depth of field for a professional corporate look." src="https://lh3.googleusercontent.com/aida-public/AB6AXuAWMr6H6w0s9-nZQkTso1ae773NoPeI7a2tTGWVJWGGYhGBLk_6hgkdesSmhC1XuZ_RavjAOX3I5ShwNAMOl19G6rdUkLARTIs-wLOf7XpjlV0xlrTZwCEgc-XigS7grgTa1f0W9_Pghc2qfcIkCIeevza1l9KzpFJdITDu6VcLAcgUk9191YfLwx4Kv-jMDO843m2iB49z2YlF4LDZ2Tik8BXKVy-rwfjqDgCVXoHt3CGn_ySa_T5FRHx_X2o-FQd2LVxPi80PUw"/>
</div>
</div>
</header>
<div className="p-section-padding space-y-8 max-w-[1200px] mx-auto">
{/*  Header Panel Card  */}
<section className="glass-panel rounded-xl p-8 relative overflow-hidden">
<div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-status-pending to-transparent"></div>
<div className="flex justify-between items-start">
<div className="space-y-2">
<div className="flex items-center gap-3">
<span className="font-label-md text-label-md px-2 py-1 rounded bg-white/10 text-primary border border-white/5">#REQ-2024-0892</span>
<div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-status-pending/20 text-status-pending border border-status-pending/30 status-glow-pending">
<span className="w-2 h-2 rounded-full bg-status-pending animate-pulse"></span>
<span className="font-label-md text-[10px] font-bold tracking-widest uppercase">PENDING</span>
</div>
</div>
<h2 className="text-headline-lg font-headline-lg text-on-surface">Q3 Server Infrastructure Upgrade</h2>
<div className="flex gap-8 pt-4">
<div>
<p className="text-label-md font-label-md text-on-surface-variant uppercase tracking-tighter mb-1">Requester</p>
<div className="flex items-center gap-2">
<img className="w-6 h-6 rounded-full" data-alt="Close-up portrait of a professional woman with a friendly expression. She has dark hair and is wearing a minimalist dark blazer. The lighting is soft and architectural, with subtle hints of indigo and purple light reflecting in the background, consistent with a premium financial application aesthetic." src="https://lh3.googleusercontent.com/aida-public/AB6AXuDJExegy-ZhJcRFXwKK7HggrA3l9YB-gP-4OfSTHrwyodj_tTgiZZA2HgwnflX5tODypKLLVaAijgm3gNJDx3RkVVzMLhsEtjkNmY4kV5mPdJdt4ttBWw2SeX_s_k4WHXZXoghzUXwYmDiIlwib9WAZaKWMbJmOtkqewPbDMtlxvwuhsqYjp5Jra7hkQVjgOwVYGKzAz9a1z016_ulylUROuYZ7EQ0xeHBfPAPODxw8WskD_ilrFwN2hx8z3Cy_HuYxm27pJDctpQ"/>
<span className="text-body-md font-medium text-on-surface">Sarah Jenkins</span>
</div>
</div>
<div>
<p className="text-label-md font-label-md text-on-surface-variant uppercase tracking-tighter mb-1">Created Date</p>
<p className="text-body-md font-medium text-on-surface">Oct 24, 2024</p>
</div>
<div>
<p className="text-label-md font-label-md text-on-surface-variant uppercase tracking-tighter mb-1">Department</p>
<p className="text-body-md font-medium text-on-surface">Technology Operations</p>
</div>
</div>
</div>
<div className="flex flex-col items-end gap-2">
<button className="flex items-center gap-2 text-primary font-label-md hover:bg-primary/10 px-4 py-2 rounded-lg transition-colors border border-primary/20">
<span className="material-symbols-outlined text-[20px]">download</span>
<span>Download PDF</span>
</button>
<p className="text-[11px] text-on-surface-variant italic">Last updated: 2 hours ago</p>
</div>
</div>
</section>
<div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
{/*  Content: Items Summary Card  */}
<div className="lg:col-span-2 space-y-6">
<section className="glass-panel rounded-xl overflow-hidden">
<div className="p-6 border-b border-white/10 flex justify-between items-center bg-white/5">
<h3 className="text-body-lg font-headline-md text-on-surface flex items-center gap-2">
<span className="material-symbols-outlined text-primary">inventory_2</span>
                                Items Summary
                            </h3>
<span className="text-label-md font-label-md text-on-surface-variant">4 Line Items</span>
</div>
<div className="overflow-x-auto">
<table className="w-full text-left">
<thead className="bg-white/5 border-b border-white/10">
<tr>
<th className="px-6 py-4 font-label-md text-label-md text-on-surface-variant uppercase">Item Description</th>
<th className="px-6 py-4 font-label-md text-label-md text-on-surface-variant uppercase text-center">Qty</th>
<th className="px-6 py-4 font-label-md text-label-md text-on-surface-variant uppercase text-right">Unit Price</th>
<th className="px-6 py-4 font-label-md text-label-md text-on-surface-variant uppercase text-right">Total</th>
</tr>
</thead>
<tbody className="divide-y divide-white/5">
<tr className="hover:bg-white/5 transition-colors">
<td className="px-6 py-4">
<p className="font-body-md text-on-surface">Dell PowerEdge R750</p>
<p className="text-body-sm text-on-surface-variant">Enterprise Grade Rack Server</p>
</td>
<td className="px-6 py-4 text-center font-label-md text-on-surface">02</td>
<td className="px-6 py-4 text-right font-label-md text-on-surface">$8,450.00</td>
<td className="px-6 py-4 text-right font-label-md text-primary font-bold">$16,900.00</td>
</tr>
<tr className="hover:bg-white/5 transition-colors">
<td className="px-6 py-4">
<p className="font-body-md text-on-surface">Cisco Catalyst 9300</p>
<p className="text-body-sm text-on-surface-variant">Network Switch - 48 Port</p>
</td>
<td className="px-6 py-4 text-center font-label-md text-on-surface">01</td>
<td className="px-6 py-4 text-right font-label-md text-on-surface">$4,200.00</td>
<td className="px-6 py-4 text-right font-label-md text-primary font-bold">$4,200.00</td>
</tr>
<tr className="hover:bg-white/5 transition-colors">
<td className="px-6 py-4">
<p className="font-body-md text-on-surface">Fiber Optic Cabling (100m)</p>
<p className="text-body-sm text-on-surface-variant">OM4 Duplex Multimode</p>
</td>
<td className="px-6 py-4 text-center font-label-md text-on-surface">05</td>
<td className="px-6 py-4 text-right font-label-md text-on-surface">$120.00</td>
<td className="px-6 py-4 text-right font-label-md text-primary font-bold">$600.00</td>
</tr>
<tr className="hover:bg-white/5 transition-colors">
<td className="px-6 py-4">
<p className="font-body-md text-on-surface">Installation Labor</p>
<p className="text-body-sm text-on-surface-variant">Professional Services - 12 Hours</p>
</td>
<td className="px-6 py-4 text-center font-label-md text-on-surface">12</td>
<td className="px-6 py-4 text-right font-label-md text-on-surface">$150.00</td>
<td className="px-6 py-4 text-right font-label-md text-primary font-bold">$1,800.00</td>
</tr>
</tbody>
<tfoot>
<tr className="bg-primary/10">
<td className="px-6 py-6 text-right font-headline-md text-on-surface uppercase tracking-wider" colSpan={3}>Grand Total</td>
<td className="px-6 py-6 text-right font-headline-md text-primary font-bold">$23,500.00</td>
</tr>
</tfoot>
</table>
</div>
</section>
{/*  Remarks/Justification  */}
<section className="glass-panel rounded-xl p-6">
<h3 className="text-body-lg font-headline-md text-on-surface flex items-center gap-2 mb-4">
<span className="material-symbols-outlined text-primary">notes</span>
                            Business Justification
                        </h3>
<p className="text-body-md text-on-surface-variant leading-relaxed">
                            Required for the seasonal scale-up of our customer portal. Current infrastructure is reaching 85% utilization during peak hours. This upgrade will ensure zero downtime and maintain 200ms latency for all enterprise endpoints. The budget was pre-allocated in the FY24 Tech refresh plan.
                        </p>
</section>
</div>
{/*  Sidebar/Flow: Vertical Stepper  */}
<div className="space-y-6">
<section className="glass-panel rounded-xl p-6 h-fit">
<h3 className="text-body-lg font-headline-md text-on-surface flex items-center gap-2 mb-8">
<span className="material-symbols-outlined text-primary">account_tree</span>
                            Approval Workflow
                        </h3>
<div className="relative pl-8 space-y-12">
{/*  Vertical Line  */}
<div className="absolute left-[15.5px] top-2 bottom-2 w-px bg-white/10"></div>
{/*  Step 1 (Completed)  */}
<div className="relative">
<div className="absolute -left-8 w-8 h-8 rounded-full bg-status-approved flex items-center justify-center text-on-primary">
<span className="material-symbols-outlined text-[20px]">check</span>
</div>
<div>
<h4 className="text-on-surface font-bold text-body-md">Created by User</h4>
<p className="text-body-sm text-on-surface-variant">Sarah Jenkins (Tech Ops)</p>
<p className="text-label-md text-[10px] mt-1 text-status-approved">COMPLETED · OCT 24, 09:12 AM</p>
</div>
</div>
{/*  Step 2 (Completed)  */}
<div className="relative">
<div className="absolute -left-8 w-8 h-8 rounded-full bg-status-approved flex items-center justify-center text-on-primary">
<span className="material-symbols-outlined text-[20px]">check</span>
</div>
<div>
<h4 className="text-on-surface font-bold text-body-md">Pending Approval by Dept Head</h4>
<p className="text-body-sm text-on-surface-variant">Michael Chen (VP Tech)</p>
<p className="text-label-md text-[10px] mt-1 text-status-approved">COMPLETED · OCT 24, 02:45 PM</p>
<div className="mt-2 p-3 rounded bg-white/5 border border-white/5">
<p className="text-body-sm italic text-on-surface-variant">"Approved. Crucial for Q3 scalability targets."</p>
</div>
</div>
</div>
{/*  Step 3 (Active)  */}
<div className="relative">
<div className="absolute -left-8 w-8 h-8 rounded-full bg-status-pending flex items-center justify-center text-on-background shadow-[0_0_10px_rgba(245,158,11,0.5)]">
<span className="material-symbols-outlined text-[20px] animate-pulse">hourglass_top</span>
</div>
<div>
<h4 className="text-primary font-bold text-body-md">Pending Approval by Finance Director</h4>
<p className="text-body-sm text-on-surface-variant">Alex Thompson (Finance)</p>
<p className="text-label-md text-[10px] mt-1 text-status-pending">CURRENT STEP · ASSIGNED TODAY</p>
</div>
</div>
{/*  Step 4 (Future)  */}
<div className="relative">
<div className="absolute -left-8 w-8 h-8 rounded-full border-2 border-white/10 bg-surface flex items-center justify-center text-white/30">
<span className="material-symbols-outlined text-[20px]">flag</span>
</div>
<div>
<h4 className="text-on-surface-variant/50 font-bold text-body-md">PO Issuance</h4>
<p className="text-body-sm text-on-surface-variant/30">Procurement Team</p>
<p className="text-label-md text-[10px] mt-1 text-on-surface-variant/30">PENDING PREVIOUS STEPS</p>
</div>
</div>
</div>
</section>
{/*  Budget Context  */}
<section className="glass-panel rounded-xl p-6 overflow-hidden relative">
<div className="absolute top-0 right-0 p-4 opacity-10">
<span className="material-symbols-outlined text-[64px]">account_balance_wallet</span>
</div>
<h3 className="text-body-sm font-label-md text-on-surface-variant uppercase mb-4 tracking-wider">Remaining Budget Dept Head</h3>
<div className="space-y-4">
<div className="flex justify-between items-end">
<div>
<p className="text-headline-md font-headline-md text-on-surface">$142,500.00</p>
<p className="text-body-sm text-on-surface-variant">of $250,000.00 annual</p>
</div>
<span className="text-status-approved font-label-md text-label-md bg-status-approved/10 px-2 py-1 rounded">ON TRACK</span>
</div>
<div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
<div className="bg-primary h-full rounded-full" style={{"width": "57%"}}></div>
</div>
</div>
</section>
</div>
</div>
</div>
{/*  Action Bar (Approver View)  */}
<div className="fixed bottom-0 left-[260px] right-0 p-6 z-50">
<div className="max-w-[1200px] mx-auto glass-panel rounded-2xl p-4 flex items-center justify-between shadow-2xl bg-surface-glass/90 ring-1 ring-white/10">
<div className="flex-1 flex items-center gap-4 mr-8">
<div className="w-full relative">
<span className="absolute left-4 top-1/2 -translate-y-1/2 material-symbols-outlined text-on-surface-variant">mode_comment</span>
<input className="w-full bg-white/5 border-white/10 rounded-xl pl-12 pr-4 py-3 text-body-md focus:ring-primary focus:border-primary placeholder:text-on-surface-variant/50 transition-all" placeholder="Add a comment for your decision..." type="text"/>
</div>
</div>
<div className="flex items-center gap-3 shrink-0">
<button className="px-8 py-3 rounded-xl border border-status-rejected text-status-rejected font-bold text-body-md hover:bg-status-rejected/10 transition-all active:scale-95 flex items-center gap-2">
<span className="material-symbols-outlined">close</span>
                        Reject
                    </button>
<button className="px-10 py-3 rounded-xl bg-status-approved text-on-primary font-bold text-body-md hover:brightness-110 shadow-[0_4px_20px_rgba(16,185,129,0.3)] transition-all active:scale-95 flex items-center gap-2">
<span className="material-symbols-outlined">check_circle</span>
                        Approve Request
                    </button>
</div>
</div>
</div>
</main>


    </>
  );
}
