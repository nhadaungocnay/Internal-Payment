import React from 'react';

export default function EmployeeDashboard() {
  return (
    <>
      
{/*  SideNavBar Shell  */}
<aside className="fixed left-0 top-0 h-full flex flex-col z-40 bg-surface-container dark:bg-surface-container h-screen w-sidebar-width rounded-r-xl backdrop-blur-md border-r border-white/10 shadow-2xl">
<div className="p-6 mb-4">
<div className="flex items-center gap-3">
<div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center text-on-primary">
<span className="material-symbols-outlined" style={{"fontVariationSettings": "\"FILL\" 1"}}>account_balance</span>
</div>
<div>
<div className="text-body-lg font-headline-md text-on-surface">FinOps Core</div>
<div className="text-body-sm font-body-sm text-on-surface-variant opacity-60">Enterprise Finance</div>
</div>
</div>
</div>
<nav className="flex-1 px-2 space-y-1">
{/*  Active Tab: My Portal  */}
<a className="bg-white/10 text-primary border-l-4 border-primary px-4 py-3 flex items-center gap-3 group transition-all duration-300" href="#">
<span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">dashboard</span>
<span className="text-label-md font-label-md">My Portal</span>
</a>
<a className="text-on-surface-variant hover:text-on-surface px-4 py-3 flex items-center gap-3 group hover:bg-white/5 transition-all duration-300" href="#">
<span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">rule</span>
<span className="text-label-md font-label-md">Approvals</span>
</a>
<a className="text-on-surface-variant hover:text-on-surface px-4 py-3 flex items-center gap-3 group hover:bg-white/5 transition-all duration-300" href="#">
<span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">account_balance_wallet</span>
<span className="text-label-md font-label-md">Budget Dashboard</span>
</a>
<a className="text-on-surface-variant hover:text-on-surface px-4 py-3 flex items-center gap-3 group hover:bg-white/5 transition-all duration-300" href="#">
<span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">settings</span>
<span className="text-label-md font-label-md">Settings</span>
</a>
</nav>
<div className="p-4 mt-auto border-t border-white/5">
<a className="text-on-surface-variant hover:text-on-surface px-4 py-3 flex items-center gap-3 group hover:bg-white/5 transition-all duration-300" href="#">
<span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">help</span>
<span className="text-label-md font-label-md">Help Center</span>
</a>
<a className="text-on-surface-variant hover:text-on-surface px-4 py-3 flex items-center gap-3 group hover:bg-white/5 transition-all duration-300" href="#">
<span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">logout</span>
<span className="text-label-md font-label-md">Logout</span>
</a>
</div>
</aside>
{/*  Main Content Area  */}
<main className="flex-1 ml-sidebar-width min-h-screen flex flex-col relative">
{/*  TopNavBar Shell  */}
<header className="sticky top-0 z-50 flex justify-between items-center w-full px-section-padding h-16 bg-surface-glass dark:bg-surface-glass backdrop-blur-md border-b border-white/10 shadow-sm">
<div className="flex items-center gap-4 flex-1">
<div className="relative w-full max-w-md">
<span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">search</span>
<input className="w-full bg-white/5 border border-white/10 rounded-lg py-2 pl-10 pr-4 text-body-sm focus:outline-none focus:border-primary/50 transition-colors" placeholder="Search requests, invoices..." type="text"/>
</div>
</div>
<div className="flex items-center gap-6">
<div className="flex items-center gap-4 text-on-surface-variant">
<button className="relative hover:bg-white/5 p-2 rounded-full transition-colors scale-95 active:scale-90">
<span className="material-symbols-outlined">notifications</span>
<span className="absolute top-2 right-2 w-2 h-2 bg-primary rounded-full ring-2 ring-background"></span>
</button>
<button className="hover:bg-white/5 p-2 rounded-full transition-colors scale-95 active:scale-90">
<span className="material-symbols-outlined">apps</span>
</button>
</div>
<div className="h-8 w-px bg-white/10 mx-2"></div>
<div className="flex items-center gap-3">
<div className="text-right">
<div className="text-label-md font-bold text-on-surface">Alex Rivera</div>
<div className="text-[10px] text-on-surface-variant uppercase tracking-wider">Sr. Product Lead</div>
</div>
<img alt="User profile" className="w-10 h-10 rounded-full border-2 border-primary/20 object-cover" data-alt="A professional headshot of a Hispanic male project lead in his late 30s with a friendly expression. He is wearing a dark navy blazer over a charcoal t-shirt, set against a blurred modern office background with soft bokeh lighting. The image style is crisp, high-resolution, and perfectly aligns with a premium dark-mode enterprise UI aesthetic." src="https://lh3.googleusercontent.com/aida-public/AB6AXuAtWOCdX1xtD00wMgwk9C2mZkIbvMWzXZOxxCWaG7CUZfjJg29Oe58ti94Jp1eLMbaKfPULWNNYeS3k8_eieu4-VR_M363NEy47pAKZSyQWyuP1Omb1A0hqRZC5MtvREp0t42l5xOi0EzgLQi5Q-y1SVXwxMntvu3SC4qmAAIX7tsbpgXTX68-l5U_-cZHEp7ho_y-5nsAzlGyWoAO6sRgGMGBcwij05UONIfvN6eO5i11rfMZEfTQjZhjsvPF2FBBcdb8FamiflA"/>
</div>
</div>
</header>
{/*  Dashboard Canvas  */}
<div className="p-section-padding space-y-gutter flex-1 overflow-y-auto">
{/*  Page Header with CTAs  */}
<div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
<div>
<h1 className="text-headline-lg font-headline-lg text-primary">My Portal</h1>
<p className="text-body-md text-on-surface-variant">Manage your corporate expenses and payment requests.</p>
</div>
<div className="flex flex-wrap items-center gap-3">
<button className="primary-gradient-btn px-4 py-2.5 rounded-lg flex items-center gap-2 text-label-md font-bold text-white">
<span className="material-symbols-outlined text-[20px]">add</span>
                        + New Request
                    </button>
<button className="primary-gradient-btn px-4 py-2.5 rounded-lg flex items-center gap-2 text-label-md font-bold text-white">
<span className="material-symbols-outlined text-[20px]">payments</span>
                        + New Advance
                    </button>
<button className="primary-gradient-btn px-4 py-2.5 rounded-lg flex items-center gap-2 text-label-md font-bold text-white">
<span className="material-symbols-outlined text-[20px]">receipt_long</span>
                        + New Payment
                    </button>
</div>
</div>
{/*  Bento Stats Grid (Optional for UX depth)  */}
<div className="grid grid-cols-1 md:grid-cols-4 gap-gutter">
<div className="glass-card p-6 rounded-xl relative overflow-hidden group">
<div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
<span className="material-symbols-outlined text-4xl">pending_actions</span>
</div>
<div className="text-body-sm text-on-surface-variant mb-1">Active Requests</div>
<div className="text-headline-md font-headline-md text-on-surface">12</div>
<div className="mt-2 text-label-md text-status-pending flex items-center gap-1">
<span className="material-symbols-outlined text-[14px]">schedule</span> 3 awaiting approval
                    </div>
</div>
<div className="glass-card p-6 rounded-xl relative overflow-hidden group">
<div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
<span className="material-symbols-outlined text-4xl">check_circle</span>
</div>
<div className="text-body-sm text-on-surface-variant mb-1">Approved Monthly</div>
<div className="text-headline-md font-headline-md text-on-surface">$24,500</div>
<div className="mt-2 text-label-md text-status-approved flex items-center gap-1">
<span className="material-symbols-outlined text-[14px]">trending_up</span> +12% from last month
                    </div>
</div>
<div className="glass-card p-6 rounded-xl relative overflow-hidden group">
<div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
<span className="material-symbols-outlined text-4xl">history</span>
</div>
<div className="text-body-sm text-on-surface-variant mb-1">Processing Time</div>
<div className="text-headline-md font-headline-md text-on-surface">1.4 Days</div>
<div className="mt-2 text-label-md text-on-surface-variant flex items-center gap-1">
                        Target: <span className="text-primary">2.0 Days</span>
</div>
</div>
<div className="glass-card p-6 rounded-xl relative overflow-hidden group border-primary/20">
<div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
<span className="material-symbols-outlined text-4xl">account_balance_wallet</span>
</div>
<div className="text-body-sm text-on-surface-variant mb-1">Next Payout</div>
<div className="text-headline-md font-headline-md text-primary">Sep 28, 2023</div>
<div className="mt-2 text-label-md text-on-surface-variant flex items-center gap-1">
                        Verified by Treasury
                    </div>
</div>
</div>
{/*  Data Table Section  */}
<div className="glass-card rounded-xl overflow-hidden">
<div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
<div className="flex items-center gap-4">
<h2 className="text-body-lg font-headline-md">Payment Requests</h2>
<div className="flex items-center gap-2 px-3 py-1 bg-white/5 rounded-full border border-white/10">
<span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
<span className="text-label-md text-on-surface-variant">Live Tracking</span>
</div>
</div>
<div className="flex items-center gap-2">
<button className="p-2 hover:bg-white/5 rounded-lg border border-white/10 transition-colors">
<span className="material-symbols-outlined text-[20px]">filter_list</span>
</button>
<button className="p-2 hover:bg-white/5 rounded-lg border border-white/10 transition-colors">
<span className="material-symbols-outlined text-[20px]">download</span>
</button>
</div>
</div>
<div className="overflow-x-auto">
<table className="w-full text-left border-collapse">
<thead>
<tr className="bg-white/2">
<th className="px-6 py-4 text-label-md text-on-surface-variant font-bold uppercase tracking-wider">ID</th>
<th className="px-6 py-4 text-label-md text-on-surface-variant font-bold uppercase tracking-wider">Type</th>
<th className="px-6 py-4 text-label-md text-on-surface-variant font-bold uppercase tracking-wider">Title</th>
<th className="px-6 py-4 text-label-md text-on-surface-variant font-bold uppercase tracking-wider">Department</th>
<th className="px-6 py-4 text-label-md text-on-surface-variant font-bold uppercase tracking-wider">Total Amount</th>
<th className="px-6 py-4 text-label-md text-on-surface-variant font-bold uppercase tracking-wider">Created Date</th>
<th className="px-6 py-4 text-label-md text-on-surface-variant font-bold uppercase tracking-wider">Status</th>
<th className="px-6 py-4"></th>
</tr>
</thead>
<tbody className="divide-y divide-white/5">
{/*  Row 1: Approved  */}
<tr className="hover:bg-white/5 transition-colors group cursor-pointer">
<td className="px-6 py-4 text-label-md font-label-md text-primary">REQ-1024</td>
<td className="px-6 py-4 text-body-sm">Expense Reimbursement</td>
<td className="px-6 py-4">
<div className="text-body-sm font-medium">Cloud Infrastructure - Q3</div>
<div className="text-[10px] text-on-surface-variant">AWS, Azure Monthly</div>
</td>
<td className="px-6 py-4 text-body-sm">Engineering</td>
<td className="px-6 py-4 text-body-sm font-bold">$12,450.00</td>
<td className="px-6 py-4 text-body-sm text-on-surface-variant">Oct 12, 2023</td>
<td className="px-6 py-4">
<span className="px-3 py-1 rounded-full text-label-md font-bold bg-status-approved/20 text-status-approved border border-status-approved/30">
                                        Approved
                                    </span>
</td>
<td className="px-6 py-4 text-right">
<span className="material-symbols-outlined text-on-surface-variant opacity-0 group-hover:opacity-100 transition-opacity">chevron_right</span>
</td>
</tr>
{/*  Row 2: Pending  */}
<tr className="hover:bg-white/5 transition-colors group cursor-pointer">
<td className="px-6 py-4 text-label-md font-label-md text-primary">REQ-1025</td>
<td className="px-6 py-4 text-body-sm">Vendor Payment</td>
<td className="px-6 py-4">
<div className="text-body-sm font-medium">Creative Agency Retainer</div>
<div className="text-[10px] text-on-surface-variant">Media &amp; Assets</div>
</td>
<td className="px-6 py-4 text-body-sm">Marketing</td>
<td className="px-6 py-4 text-body-sm font-bold">$5,000.00</td>
<td className="px-6 py-4 text-body-sm text-on-surface-variant">Oct 14, 2023</td>
<td className="px-6 py-4">
<span className="px-3 py-1 rounded-full text-label-md font-bold bg-status-pending/20 text-status-pending border border-status-pending/30">
                                        Pending
                                    </span>
</td>
<td className="px-6 py-4 text-right">
<span className="material-symbols-outlined text-on-surface-variant opacity-0 group-hover:opacity-100 transition-opacity">chevron_right</span>
</td>
</tr>
{/*  Row 3: Rejected  */}
<tr className="hover:bg-white/5 transition-colors group cursor-pointer">
<td className="px-6 py-4 text-label-md font-label-md text-primary">REQ-1026</td>
<td className="px-6 py-4 text-body-sm">Travel Advance</td>
<td className="px-6 py-4">
<div className="text-body-sm font-medium">FinTech Summit - London</div>
<div className="text-[10px] text-on-surface-variant">Flight &amp; Hotel</div>
</td>
<td className="px-6 py-4 text-body-sm">Leadership</td>
<td className="px-6 py-4 text-body-sm font-bold">$3,200.00</td>
<td className="px-6 py-4 text-body-sm text-on-surface-variant">Oct 15, 2023</td>
<td className="px-6 py-4">
<span className="px-3 py-1 rounded-full text-label-md font-bold bg-status-rejected/20 text-status-rejected border border-status-rejected/30">
                                        Rejected
                                    </span>
</td>
<td className="px-6 py-4 text-right">
<span className="material-symbols-outlined text-on-surface-variant opacity-0 group-hover:opacity-100 transition-opacity">chevron_right</span>
</td>
</tr>
{/*  Row 4: Draft  */}
<tr className="hover:bg-white/5 transition-colors group cursor-pointer">
<td className="px-6 py-4 text-label-md font-label-md text-primary">REQ-1027</td>
<td className="px-6 py-4 text-body-sm">Misc Equipment</td>
<td className="px-6 py-4">
<div className="text-body-sm font-medium">Ergonomic Upgrades</div>
<div className="text-[10px] text-on-surface-variant">Personal Office Stipend</div>
</td>
<td className="px-6 py-4 text-body-sm">Operations</td>
<td className="px-6 py-4 text-body-sm font-bold">$450.00</td>
<td className="px-6 py-4 text-body-sm text-on-surface-variant">Oct 16, 2023</td>
<td className="px-6 py-4">
<span className="px-3 py-1 rounded-full text-label-md font-bold bg-status-draft/20 text-status-draft border border-status-draft/30">
                                        Draft
                                    </span>
</td>
<td className="px-6 py-4 text-right">
<span className="material-symbols-outlined text-on-surface-variant opacity-0 group-hover:opacity-100 transition-opacity">chevron_right</span>
</td>
</tr>
</tbody>
</table>
</div>
{/*  Footer Pagination  */}
<div className="px-6 py-4 bg-white/2 flex items-center justify-between">
<div className="text-body-sm text-on-surface-variant">Showing <span className="text-on-surface font-medium">1-4</span> of <span className="text-on-surface font-medium">48</span> requests</div>
<div className="flex items-center gap-2">
<button className="p-2 hover:bg-white/5 rounded-lg text-on-surface-variant disabled:opacity-30" disabled={true}>
<span className="material-symbols-outlined">first_page</span>
</button>
<button className="p-2 hover:bg-white/5 rounded-lg text-on-surface-variant">
<span className="material-symbols-outlined">chevron_left</span>
</button>
<div className="flex items-center px-4">
<span className="w-8 h-8 flex items-center justify-center bg-primary/20 text-primary rounded-lg text-label-md font-bold">1</span>
<span className="w-8 h-8 flex items-center justify-center hover:bg-white/5 text-on-surface-variant rounded-lg text-label-md font-bold cursor-pointer">2</span>
<span className="w-8 h-8 flex items-center justify-center hover:bg-white/5 text-on-surface-variant rounded-lg text-label-md font-bold cursor-pointer">3</span>
</div>
<button className="p-2 hover:bg-white/5 rounded-lg text-on-surface-variant">
<span className="material-symbols-outlined">chevron_right</span>
</button>
<button className="p-2 hover:bg-white/5 rounded-lg text-on-surface-variant">
<span className="material-symbols-outlined">last_page</span>
</button>
</div>
</div>
</div>
{/*  Approval Timeline Preview (UX Anchor)  */}
<div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter">
<div className="lg:col-span-2 glass-card rounded-xl p-6">
<h3 className="text-body-lg font-headline-md mb-6">Request Insights</h3>
<div className="h-48 w-full flex items-end gap-2 px-2">
{/*  Simulated Chart  */}
<div className="flex-1 bg-primary/10 rounded-t-lg relative group transition-all duration-300 hover:bg-primary/30" style={{"height": "40%"}}>
<div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 bg-surface-container border border-white/10 px-2 py-1 rounded text-[10px] text-primary whitespace-nowrap">$4k</div>
</div>
<div className="flex-1 bg-primary/10 rounded-t-lg relative group transition-all duration-300 hover:bg-primary/30" style={{"height": "60%"}}>
<div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 bg-surface-container border border-white/10 px-2 py-1 rounded text-[10px] text-primary whitespace-nowrap">$6k</div>
</div>
<div className="flex-1 bg-primary/40 rounded-t-lg relative group transition-all duration-300 hover:bg-primary/60" style={{"height": "85%"}}>
<div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 bg-surface-container border border-white/10 px-2 py-1 rounded text-[10px] text-primary whitespace-nowrap">$8.5k</div>
</div>
<div className="flex-1 bg-primary/10 rounded-t-lg relative group transition-all duration-300 hover:bg-primary/30" style={{"height": "30%"}}>
<div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 bg-surface-container border border-white/10 px-2 py-1 rounded text-[10px] text-primary whitespace-nowrap">$3k</div>
</div>
<div className="flex-1 bg-primary/10 rounded-t-lg relative group transition-all duration-300 hover:bg-primary/30" style={{"height": "55%"}}>
<div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 bg-surface-container border border-white/10 px-2 py-1 rounded text-[10px] text-primary whitespace-nowrap">$5.5k</div>
</div>
<div className="flex-1 bg-primary/10 rounded-t-lg relative group transition-all duration-300 hover:bg-primary/30" style={{"height": "70%"}}>
<div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 bg-surface-container border border-white/10 px-2 py-1 rounded text-[10px] text-primary whitespace-nowrap">$7k</div>
</div>
</div>
<div className="flex justify-between mt-4 text-[10px] text-on-surface-variant font-label-md px-2">
<span>MAY</span><span>JUN</span><span>JUL</span><span>AUG</span><span>SEP</span><span>OCT</span>
</div>
</div>
<div className="glass-card rounded-xl p-6">
<h3 className="text-body-lg font-headline-md mb-6">Recent Activity</h3>
<div className="space-y-6 relative">
<div className="absolute left-[11px] top-2 bottom-2 w-px bg-white/10"></div>
<div className="flex gap-4 relative">
<div className="w-6 h-6 rounded-full bg-status-approved flex items-center justify-center z-10 shadow-[0_0_10px_rgba(16,185,129,0.4)]">
<span className="material-symbols-outlined text-[14px] text-white font-bold">check</span>
</div>
<div>
<div className="text-body-sm font-medium">REQ-1024 Approved</div>
<div className="text-[11px] text-on-surface-variant">By Finance Team • 2h ago</div>
</div>
</div>
<div className="flex gap-4 relative">
<div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center z-10 shadow-[0_0_10px_rgba(192,193,255,0.4)]">
<span className="material-symbols-outlined text-[14px] text-on-primary font-bold">edit</span>
</div>
<div>
<div className="text-body-sm font-medium">Draft Created</div>
<div className="text-[11px] text-on-surface-variant">REQ-1027 Equipment Stipend • 5h ago</div>
</div>
</div>
<div className="flex gap-4 relative">
<div className="w-6 h-6 rounded-full bg-status-rejected flex items-center justify-center z-10 shadow-[0_0_10px_rgba(244,63,94,0.4)]">
<span className="material-symbols-outlined text-[14px] text-white font-bold">close</span>
</div>
<div>
<div className="text-body-sm font-medium">REQ-1026 Rejected</div>
<div className="text-[11px] text-on-surface-variant">Policy mismatch: Travel Advance • 1d ago</div>
</div>
</div>
</div>
</div>
</div>
</div>
{/*  Glass Action Bar (Sticky Footer Style)  */}
<div className="sticky bottom-4 mx-section-padding p-3 glass-card rounded-xl flex items-center justify-between z-40 mb-6 mt-auto">
<div className="flex items-center gap-4 px-3">
<span className="material-symbols-outlined text-primary">info</span>
<span className="text-body-sm text-on-surface-variant">System maintenance scheduled for Sunday, 02:00 AM UTC.</span>
</div>
<button className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-label-md transition-colors border border-white/10">
                Dismiss Notice
            </button>
</div>
</main>


    </>
  );
}
