import React from 'react';

export default function BudgetDashboard() {
  return (
    <>
      
{/*  Sidebar Shell  */}
<aside className="fixed left-0 top-0 h-full flex flex-col z-40 bg-surface-container dark:bg-surface-container h-screen w-sidebar-width rounded-r-xl backdrop-blur-md border-r border-white/10 shadow-2xl">
<div className="p-6 flex flex-col gap-1">
<div className="flex items-center gap-3">
<div className="w-10 h-10 rounded-lg bg-gradient-to-br from-gradient-primary-start to-gradient-primary-end flex items-center justify-center">
<span className="material-symbols-outlined text-white" style={{"fontVariationSettings": "\"FILL\" 1"}}>account_balance_wallet</span>
</div>
<div>
<h2 className="text-body-lg font-headline-md text-on-surface">FinOps Core</h2>
<p className="text-[10px] text-label-md font-label-md uppercase tracking-wider text-outline">Enterprise Finance</p>
</div>
</div>
</div>
<nav className="flex-1 px-2 py-4 flex flex-col gap-1">
<a className="text-on-surface-variant hover:text-on-surface px-4 py-3 flex items-center gap-3 hover:bg-white/5 transition-all duration-300 group" href="#">
<span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">dashboard</span>
<span className="text-label-md font-label-md">My Portal</span>
</a>
<a className="text-on-surface-variant hover:text-on-surface px-4 py-3 flex items-center gap-3 hover:bg-white/5 transition-all duration-300 group" href="#">
<span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">rule</span>
<span className="text-label-md font-label-md">Approvals</span>
</a>
<a className="bg-white/10 text-primary border-l-4 border-primary px-4 py-3 flex items-center gap-3 transition-all duration-300 group" href="#">
<span className="material-symbols-outlined group-hover:translate-x-1 transition-transform" style={{"fontVariationSettings": "\"FILL\" 1"}}>account_balance_wallet</span>
<span className="text-label-md font-label-md font-bold">Budget Dashboard</span>
</a>
<a className="text-on-surface-variant hover:text-on-surface px-4 py-3 flex items-center gap-3 hover:bg-white/5 transition-all duration-300 group" href="#">
<span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">settings</span>
<span className="text-label-md font-label-md">Settings</span>
</a>
</nav>
<div className="p-2 border-t border-white/5">
<a className="text-on-surface-variant hover:text-on-surface px-4 py-3 flex items-center gap-3 hover:bg-white/5 transition-all duration-300 group" href="#">
<span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">help</span>
<span className="text-label-md font-label-md">Help Center</span>
</a>
<a className="text-on-surface-variant hover:text-on-surface px-4 py-3 flex items-center gap-3 hover:bg-white/5 transition-all duration-300 group" href="#">
<span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">logout</span>
<span className="text-label-md font-label-md">Logout</span>
</a>
</div>
</aside>
{/*  Main Canvas  */}
<main className="ml-sidebar-width min-h-screen flex flex-col">
{/*  TopNavBar  */}
<header className="sticky top-0 z-50 flex justify-between items-center w-full px-section-padding h-16 bg-surface-glass backdrop-blur-md border-b border-white/10 shadow-sm">
<div className="flex items-center gap-8">
<h1 className="text-headline-md font-headline-md font-bold text-primary">Budget Overview</h1>
<div className="relative w-64 md:w-96">
<span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-body-sm">search</span>
<input className="w-full bg-white/5 border border-white/10 rounded-lg py-1.5 pl-10 pr-4 text-body-sm focus:outline-none focus:border-primary/50 transition-colors" placeholder="Search analytics..." type="text"/>
</div>
</div>
<div className="flex items-center gap-4">
<button className="w-10 h-10 rounded-full hover:bg-white/5 flex items-center justify-center transition-colors">
<span className="material-symbols-outlined text-primary">notifications</span>
</button>
<button className="w-10 h-10 rounded-full hover:bg-white/5 flex items-center justify-center transition-colors">
<span className="material-symbols-outlined text-primary">apps</span>
</button>
<div className="h-8 w-px bg-white/10 mx-2"></div>
<div className="flex items-center gap-3 cursor-pointer hover:bg-white/5 p-1 pr-3 rounded-full transition-colors">
<img alt="User Profile" className="w-8 h-8 rounded-full border border-primary/30" data-alt="A professional headshot of a financial officer in a sleek modern office, soft bokeh lighting, premium dark professional attire, cinematic composition, shallow depth of field, sharp detail on eyes and facial features, sophisticated executive aesthetic." src="https://lh3.googleusercontent.com/aida-public/AB6AXuChS2NlGckWSucey_9nzdWpEkVujmugViteflR2ff3sOify9Xh1Ckymq-se90GtpEknH-IyzZSUKy8sOAV8x1ugte-us8ZU1ITg5v7kKiJCOFGMEADSLEqGcJ95r05O4YgZzegvGpcfGgSyeHjmg8UuLBqSKSbtocIaCaDVBzDoMZzpkZiMgJWnbaWgaPR7u8f0wjh6p5sd3qZeApiAiSkGVcljqtTYGgvBVBfl0A0Ng_NL73xZdv2bZ5-K2J79TXWyqFCxKnGejw"/>
<span className="text-label-md font-label-md text-on-surface hidden lg:block">Alex Sterling</span>
</div>
</div>
</header>
{/*  Dashboard Content  */}
<div className="p-8 space-y-8 max-w-container-max mx-auto w-full">
{/*  Metric Cards Row  */}
<div className="grid grid-cols-1 md:grid-cols-3 gap-gutter">
{/*  Total Budget  */}
<div className="glass-card rounded-xl p-6 relative overflow-hidden group">
<div className="absolute -right-4 -top-4 w-24 h-24 bg-primary/10 rounded-full blur-2xl group-hover:bg-primary/20 transition-colors"></div>
<div className="flex justify-between items-start mb-4">
<div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
<span className="material-symbols-outlined text-primary">payments</span>
</div>
<span className="text-status-approved text-label-md font-label-md flex items-center gap-1">
<span className="material-symbols-outlined text-xs">trending_up</span>
                            +12.5%
                        </span>
</div>
<p className="text-on-surface-variant text-label-md font-label-md uppercase tracking-widest mb-1">Total Budget</p>
<h3 className="text-display-lg font-display-lg font-bold tracking-tight">$4.2M</h3>
<p className="text-outline text-body-sm mt-2">Fiscal Year 2024 Allocation</p>
</div>
{/*  Reserved Funds  */}
<div className="glass-card rounded-xl p-6 relative overflow-hidden group">
<div className="absolute -right-4 -top-4 w-24 h-24 bg-secondary/10 rounded-full blur-2xl group-hover:bg-secondary/20 transition-colors"></div>
<div className="flex justify-between items-start mb-4">
<div className="w-12 h-12 rounded-lg bg-secondary/10 flex items-center justify-center">
<span className="material-symbols-outlined text-secondary">lock</span>
</div>
<span className="text-status-pending text-label-md font-label-md">Pending Review</span>
</div>
<p className="text-on-surface-variant text-label-md font-label-md uppercase tracking-widest mb-1">Reserved Funds</p>
<h3 className="text-display-lg font-display-lg font-bold tracking-tight">$840K</h3>
<p className="text-outline text-body-sm mt-2">Locked for Q4 Infrastructure</p>
</div>
{/*  Spent Funds  */}
<div className="glass-card rounded-xl p-6 relative overflow-hidden group">
<div className="absolute -right-4 -top-4 w-24 h-24 bg-tertiary/10 rounded-full blur-2xl group-hover:bg-tertiary/20 transition-colors"></div>
<div className="flex justify-between items-start mb-4">
<div className="w-12 h-12 rounded-lg bg-tertiary/10 flex items-center justify-center">
<span className="material-symbols-outlined text-tertiary">receipt_long</span>
</div>
<span className="text-on-surface-variant text-label-md font-label-md">Utilization: 68%</span>
</div>
<p className="text-on-surface-variant text-label-md font-label-md uppercase tracking-widest mb-1">Spent Funds</p>
<h3 className="text-display-lg font-display-lg font-bold tracking-tight">$2.1M</h3>
<div className="w-full h-1.5 bg-white/5 rounded-full mt-4 overflow-hidden">
<div className="h-full bg-gradient-to-r from-tertiary to-tertiary-container w-[68%]"></div>
</div>
</div>
</div>
{/*  Main Analytics Section (Bento Grid)  */}
<div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
{/*  Stacked Bar Chart Visualization  */}
<div className="lg:col-span-8 glass-card rounded-xl p-8 flex flex-col min-h-[450px]">
<div className="flex justify-between items-center mb-10">
<div>
<h4 className="text-headline-md font-headline-md text-on-surface">Fund Distribution</h4>
<p className="text-body-sm text-outline">Allocation trends by department over current quarter</p>
</div>
<div className="flex gap-2">
<button className="px-3 py-1.5 rounded-lg bg-white/5 text-label-md font-label-md border border-white/10 hover:bg-white/10 transition-colors">Weekly</button>
<button className="px-3 py-1.5 rounded-lg bg-primary/20 text-primary text-label-md font-label-md border border-primary/20 transition-colors">Monthly</button>
</div>
</div>
<div className="flex-1 flex items-end justify-between gap-4 h-64 mb-6">
{/*  Chart Bar 1  */}
<div className="flex-1 flex flex-col items-center gap-3 h-full justify-end group">
<div className="w-full flex flex-col items-center gap-0.5 chart-bar-glow">
<div className="w-full bg-primary/40 rounded-t-sm h-12 transition-all duration-500 group-hover:bg-primary/60" title="Reserved: $20k"></div>
<div className="w-full bg-gradient-to-t from-primary/80 to-primary rounded-b-sm h-32 transition-all duration-500 group-hover:scale-y-105 origin-bottom" title="Spent: $120k"></div>
</div>
<span className="text-label-md font-label-md text-outline">OCT</span>
</div>
{/*  Chart Bar 2  */}
<div className="flex-1 flex flex-col items-center gap-3 h-full justify-end group">
<div className="w-full flex flex-col items-center gap-0.5 chart-bar-glow">
<div className="w-full bg-primary/40 rounded-t-sm h-20 transition-all duration-500 group-hover:bg-primary/60"></div>
<div className="w-full bg-gradient-to-t from-primary/80 to-primary rounded-b-sm h-24 transition-all duration-500 group-hover:scale-y-105 origin-bottom"></div>
</div>
<span className="text-label-md font-label-md text-outline">NOV</span>
</div>
{/*  Chart Bar 3  */}
<div className="flex-1 flex flex-col items-center gap-3 h-full justify-end group">
<div className="w-full flex flex-col items-center gap-0.5 chart-bar-glow">
<div className="w-full bg-primary/40 rounded-t-sm h-16 transition-all duration-500 group-hover:bg-primary/60"></div>
<div className="w-full bg-gradient-to-t from-primary/80 to-primary rounded-b-sm h-40 transition-all duration-500 group-hover:scale-y-105 origin-bottom"></div>
</div>
<span className="text-label-md font-label-md text-outline font-bold text-primary">DEC</span>
</div>
{/*  Chart Bar 4  */}
<div className="flex-1 flex flex-col items-center gap-3 h-full justify-end group">
<div className="w-full flex flex-col items-center gap-0.5 chart-bar-glow">
<div className="w-full bg-primary/40 rounded-t-sm h-28 transition-all duration-500 group-hover:bg-primary/60"></div>
<div className="w-full bg-gradient-to-t from-primary/80 to-primary rounded-b-sm h-16 transition-all duration-500 group-hover:scale-y-105 origin-bottom"></div>
</div>
<span className="text-label-md font-label-md text-outline">JAN</span>
</div>
{/*  Chart Bar 5  */}
<div className="flex-1 flex flex-col items-center gap-3 h-full justify-end group">
<div className="w-full flex flex-col items-center gap-0.5 chart-bar-glow">
<div className="w-full bg-primary/40 rounded-t-sm h-10 transition-all duration-500 group-hover:bg-primary/60"></div>
<div className="w-full bg-gradient-to-t from-primary/80 to-primary rounded-b-sm h-36 transition-all duration-500 group-hover:scale-y-105 origin-bottom"></div>
</div>
<span className="text-label-md font-label-md text-outline">FEB</span>
</div>
</div>
<div className="flex gap-8 border-t border-white/5 pt-6">
<div className="flex items-center gap-2">
<div className="w-3 h-3 rounded-full bg-primary"></div>
<span className="text-body-sm text-on-surface-variant">Actual Spending</span>
</div>
<div className="flex items-center gap-2">
<div className="w-3 h-3 rounded-full bg-primary/40"></div>
<span className="text-body-sm text-on-surface-variant">Reserved Capital</span>
</div>
</div>
</div>
{/*  Department Breakdown  */}
<div className="lg:col-span-4 glass-card rounded-xl p-8">
<h4 className="text-body-lg font-headline-md text-on-surface mb-6">Active Allocations</h4>
<div className="space-y-6">
<div className="flex flex-col gap-2">
<div className="flex justify-between items-center text-label-md font-label-md">
<span className="text-on-surface">R&amp;D Development</span>
<span className="text-primary">$1.2M</span>
</div>
<div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
<div className="h-full bg-primary w-[85%]"></div>
</div>
</div>
<div className="flex flex-col gap-2">
<div className="flex justify-between items-center text-label-md font-label-md">
<span className="text-on-surface">Cloud Infrastructure</span>
<span className="text-secondary">$850K</span>
</div>
<div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
<div className="h-full bg-secondary w-[62%]"></div>
</div>
</div>
<div className="flex flex-col gap-2">
<div className="flex justify-between items-center text-label-md font-label-md">
<span className="text-on-surface">Global Operations</span>
<span className="text-tertiary">$420K</span>
</div>
<div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
<div className="h-full bg-tertiary w-[45%]"></div>
</div>
</div>
<div className="flex flex-col gap-2">
<div className="flex justify-between items-center text-label-md font-label-md">
<span className="text-on-surface">Talent Acquisition</span>
<span className="text-on-surface-variant">$200K</span>
</div>
<div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
<div className="h-full bg-outline w-[30%]"></div>
</div>
</div>
</div>
<div className="mt-8 pt-8 border-t border-white/5">
<button className="w-full py-4 rounded-xl bg-gradient-to-r from-gradient-primary-start to-gradient-primary-end text-white text-label-md font-label-md hover:opacity-90 transition-opacity flex items-center justify-center gap-2 shadow-lg shadow-primary/20 active:scale-95 transition-transform">
<span className="material-symbols-outlined text-sm">add</span>
                            Request New Allocation
                        </button>
</div>
</div>
</div>
{/*  Approval Timeline & History  */}
<div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter">
{/*  Recent Transactions  */}
<div className="glass-card rounded-xl overflow-hidden flex flex-col">
<div className="p-6 border-b border-white/5 flex justify-between items-center">
<h4 className="text-body-lg font-headline-md text-on-surface">Budget Adjustments</h4>
<button className="text-primary text-label-md font-label-md hover:underline">View All</button>
</div>
<div className="p-0">
<table className="w-full text-left">
<thead className="bg-white/5">
<tr>
<th className="px-6 py-3 text-label-md font-label-md text-outline uppercase">Project</th>
<th className="px-6 py-3 text-label-md font-label-md text-outline uppercase">Status</th>
<th className="px-6 py-3 text-label-md font-label-md text-outline uppercase text-right">Amount</th>
</tr>
</thead>
<tbody className="divide-y divide-white/5">
<tr className="hover:bg-white/5 transition-colors group">
<td className="px-6 py-4">
<div className="flex items-center gap-3">
<div className="w-8 h-8 rounded bg-primary/20 flex items-center justify-center">
<span className="material-symbols-outlined text-primary text-lg">memory</span>
</div>
<div>
<p className="text-body-sm font-bold text-on-surface">AI Compute Expansion</p>
<p className="text-[10px] text-outline font-label-md">Server Ops</p>
</div>
</div>
</td>
<td className="px-6 py-4">
<span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-status-approved/10 text-status-approved">
                                            Processed
                                        </span>
</td>
<td className="px-6 py-4 text-right">
<span className="text-label-md font-label-md font-bold text-on-surface">+$42,000.00</span>
</td>
</tr>
<tr className="hover:bg-white/5 transition-colors group">
<td className="px-6 py-4">
<div className="flex items-center gap-3">
<div className="w-8 h-8 rounded bg-secondary/20 flex items-center justify-center">
<span className="material-symbols-outlined text-secondary text-lg">public</span>
</div>
<div>
<p className="text-body-sm font-bold text-on-surface">EU Data Center Rent</p>
<p className="text-[10px] text-outline font-label-md">Facility</p>
</div>
</div>
</td>
<td className="px-6 py-4">
<span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-status-pending/10 text-status-pending">
                                            Awaiting Approval
                                        </span>
</td>
<td className="px-6 py-4 text-right">
<span className="text-label-md font-label-md font-bold text-on-surface">-$15,400.00</span>
</td>
</tr>
<tr className="hover:bg-white/5 transition-colors group">
<td className="px-6 py-4">
<div className="flex items-center gap-3">
<div className="w-8 h-8 rounded bg-tertiary/20 flex items-center justify-center">
<span className="material-symbols-outlined text-tertiary text-lg">margin</span>
</div>
<div>
<p className="text-body-sm font-bold text-on-surface">Q4 Lead Gen Campaign</p>
<p className="text-[10px] text-outline font-label-md">Marketing</p>
</div>
</div>
</td>
<td className="px-6 py-4">
<span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-status-rejected/10 text-status-rejected">
                                            Exceeded Limit
                                        </span>
</td>
<td className="px-6 py-4 text-right">
<span className="text-label-md font-label-md font-bold text-on-surface">+$8,000.00</span>
</td>
</tr>
</tbody>
</table>
</div>
</div>
{/*  Approval Timeline  */}
<div className="glass-card rounded-xl p-8">
<h4 className="text-body-lg font-headline-md text-on-surface mb-8">Quarterly Review Cycle</h4>
<div className="relative space-y-10 pl-6">
{/*  Line  */}
<div className="absolute left-[7px] top-1 bottom-1 w-px bg-white/10"></div>
{/*  Step 1 (Completed)  */}
<div className="relative flex gap-6">
<div className="absolute -left-6 w-3.5 h-3.5 rounded-full bg-status-approved ring-4 ring-status-approved/10 z-10">
<div className="absolute inset-0 flex items-center justify-center">
<span className="material-symbols-outlined text-[10px] text-white font-bold">check</span>
</div>
</div>
<div>
<h5 className="text-body-sm font-bold text-on-surface">Initial Allocation Finalized</h5>
<p className="text-body-sm text-outline">Q4 budget baseline established by treasury.</p>
<span className="text-label-md font-label-md text-status-approved mt-2 inline-block">Sep 28, 2023</span>
</div>
</div>
{/*  Step 2 (Active)  */}
<div className="relative flex gap-6">
<div className="absolute -left-6 w-3.5 h-3.5 rounded-full bg-primary ring-8 ring-primary/20 animate-pulse z-10"></div>
<div>
<h5 className="text-body-sm font-bold text-on-surface">Mid-Quarter Performance Audit</h5>
<p className="text-body-sm text-outline">Reviewing cloud consumption and operational overhead.</p>
<div className="mt-3 flex items-center gap-3">
<div className="flex -space-x-2">
<img className="w-6 h-6 rounded-full border border-surface-container" data-alt="Close up portrait of a technology auditor, professional and focused, high-end office background, minimalist aesthetic, sharp focus, deep depth." src="https://lh3.googleusercontent.com/aida-public/AB6AXuCGYIV1iX8Qjk6BYjxjNzQgkZz0Orch1uTncak5fdQtNNfj5nyHXA-rleW0a5NYAsPmoYs_78gb8CDAwczruH3qi48HDgPYcqfszMxA7aHeOxhLruPNjtWiO1kr1yyKxMhvhHr2BGnN2RKY5ltLwk_zmYVYeqPYh6r0TKKiLueH_U_CSXJu-qGSxtqtA0W3XVHB078sejLze_5YooI0xI6dDGtyjtwR5JfG38byi5MWGCpIkrihrEtYHwLge5Qj8pp9t0EEAEunqw"/>
<img className="w-6 h-6 rounded-full border border-surface-container" data-alt="Professional female executive portrait, sophisticated lighting, corporate office environment, high resolution, soft cinematic look." src="https://lh3.googleusercontent.com/aida-public/AB6AXuDdWYD9bQ11fHrI1dgk1TIYRqZfbxmV2cYxQqGzzq5bqucTiqiKJ3cPwCzbQNwjl93Io8jKc6q9uFOJdlVsXDgBBQf5iqRbFthSH92LMCobStiyBcqEJKd_UpKCpgnAY9Lew9SVkTwD6IxJb18-dK739s5sDhOd1trLpo8IJgA5v8lbDSP6STjC4xn0z5wbFEGgJzCzpkPMt-pZh_AhYgdn0KgVrV07UFAVrnlvdnB_hTTgAdpfmHPJd32Hq9puWmthIjehwoP8_Q"/>
</div>
<span className="text-label-md font-label-md text-primary font-bold">IN PROGRESS</span>
</div>
</div>
</div>
{/*  Step 3 (Upcoming)  */}
<div className="relative flex gap-6">
<div className="absolute -left-6 w-3.5 h-3.5 rounded-full border-2 border-white/20 bg-surface-container z-10"></div>
<div>
<h5 className="text-body-sm font-bold text-outline">Year-End Adjustment Window</h5>
<p className="text-body-sm text-outline/50">Final re-allocations before the next fiscal cycle.</p>
<span className="text-label-md font-label-md text-outline/50 mt-2 inline-block">Dec 15, 2023</span>
</div>
</div>
</div>
</div>
</div>
</div>
{/*  Sticky Bottom ActionBar (Suppressed as per rules on dashboard, but can be used for contextual alerts)  */}
<div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 glass-card px-6 py-3 rounded-full flex items-center gap-6 shadow-2xl border-white/20 hidden lg:flex">
<div className="flex items-center gap-2">
<div className="w-2 h-2 rounded-full bg-status-approved animate-ping"></div>
<span className="text-label-md font-label-md text-on-surface">System Online: Live Data Stream</span>
</div>
<div className="h-4 w-px bg-white/20"></div>
<div className="flex items-center gap-4">
<span className="text-label-md font-label-md text-outline">Last Sync: 2m ago</span>
<button className="text-primary text-label-md font-label-md hover:scale-105 active:scale-95 transition-transform flex items-center gap-1">
<span className="material-symbols-outlined text-sm">refresh</span>
                    Refresh
                </button>
</div>
</div>
</main>


    </>
  );
}
