import React from 'react';

export default function RequestForm() {
  return (
    <>
      
{/*  SideNavBar  */}
<nav className="fixed left-0 top-0 h-full flex flex-col z-40 bg-surface-container dark:bg-surface-container h-screen w-sidebar-width rounded-r-xl backdrop-blur-md border-r border-white/10 shadow-2xl">
<div className="p-6 flex items-center gap-4">
<div className="w-10 h-10 rounded-lg primary-gradient flex items-center justify-center">
<span className="material-symbols-outlined text-white" style={{"fontVariationSettings": "\"FILL\" 1"}}>account_balance_wallet</span>
</div>
<div>
<h1 className="text-body-lg font-headline-md text-on-surface">FinOps Core</h1>
<p className="text-label-md text-on-surface-variant">Enterprise Finance</p>
</div>
</div>
<div className="flex-1 px-4 mt-8 space-y-2">
<a className="text-on-surface-variant hover:text-on-surface px-4 py-3 flex items-center gap-3 hover:bg-white/5 transition-all duration-300 rounded-xl group" href="#">
<span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">dashboard</span>
<span className="font-body-sm">My Portal</span>
</a>
<a className="bg-white/10 text-primary border-l-4 border-primary px-4 py-3 flex items-center gap-3 transition-all duration-300 rounded-r-xl" href="#">
<span className="material-symbols-outlined">rule</span>
<span className="font-body-sm">Approvals</span>
</a>
<a className="text-on-surface-variant hover:text-on-surface px-4 py-3 flex items-center gap-3 hover:bg-white/5 transition-all duration-300 rounded-xl group" href="#">
<span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">account_balance_wallet</span>
<span className="font-body-sm">Budget Dashboard</span>
</a>
<a className="text-on-surface-variant hover:text-on-surface px-4 py-3 flex items-center gap-3 hover:bg-white/5 transition-all duration-300 rounded-xl group" href="#">
<span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">settings</span>
<span className="font-body-sm">Settings</span>
</a>
</div>
<div className="p-4 border-t border-white/10 space-y-2 mb-4">
<a className="text-on-surface-variant hover:text-on-surface px-4 py-3 flex items-center gap-3 hover:bg-white/5 transition-all duration-300 rounded-xl" href="#">
<span className="material-symbols-outlined">help</span>
<span className="font-body-sm">Help Center</span>
</a>
<a className="text-on-surface-variant hover:text-on-surface px-4 py-3 flex items-center gap-3 hover:bg-white/5 transition-all duration-300 rounded-xl" href="#">
<span className="material-symbols-outlined">logout</span>
<span className="font-body-sm">Logout</span>
</a>
</div>
</nav>
{/*  Main Content Shell  */}
<div className="ml-sidebar-width min-h-screen flex flex-col">
{/*  TopNavBar  */}
<header className="sticky top-0 z-50 flex justify-between items-center w-full px-section-padding h-16 bg-surface-glass backdrop-blur-md border-b border-white/10 shadow-sm">
<div className="flex items-center gap-4">
<h2 className="text-headline-md font-headline-md font-bold text-primary">New Payment Request</h2>
</div>
<div className="flex items-center gap-6">
<div className="relative group">
<input className="bg-white/5 border border-white/10 rounded-full px-10 py-1.5 text-body-sm focus:outline-none focus:border-primary transition-all w-64" placeholder="Search workflows..." type="text"/>
<span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-sm">search</span>
</div>
<div className="flex items-center gap-4">
<button className="w-10 h-10 rounded-full hover:bg-white/5 transition-colors flex items-center justify-center">
<span className="material-symbols-outlined text-primary">notifications</span>
</button>
<button className="w-10 h-10 rounded-full hover:bg-white/5 transition-colors flex items-center justify-center">
<span className="material-symbols-outlined text-primary">apps</span>
</button>
<div className="w-8 h-8 rounded-full bg-surface-container-high border border-white/10 overflow-hidden">
<img alt="User profile" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDpSMonHr6y2o6-Krpnojleb_qcDHP4A12f_yfV9In8Ov9ufOcW4HhZJm4KWq1lhU4djdZraOOwi1DeW-OHLtQeKh5LbC-tckS2dDyhejyVM73bawFr-ez8B1fwaXYIh804gEnm8LKKFg3A_Ail5-0mgUcCWkXlOSRBU8kNd-p8jW9gHn5_ViJAnUD5nmglJqMvmcvpRqVbDsWUZ-FEzltW7djZ-P3Wht9ArmQufuVAy3AoOCfFxjzGa4ckyftFXgzFr-iy3O44jQ"/>
</div>
</div>
</div>
</header>
{/*  Main Form Area  */}
<main className="flex-1 p-8 pb-32 flex justify-center overflow-y-auto">
<div className="w-full max-w-4xl space-y-8">
{/*  Section 1: General Info  */}
<section className="glass-panel p-8 rounded-xl space-y-6">
<div className="flex items-center gap-3 border-b border-white/5 pb-4">
<span className="material-symbols-outlined text-primary" style={{"fontVariationSettings": "\"FILL\" 1"}}>info</span>
<h3 className="font-headline-md text-body-lg text-on-surface">General Information</h3>
</div>
<div className="grid grid-cols-1 md:grid-cols-2 gap-form-gap">
<div className="col-span-full">
<label className="block text-body-sm text-on-surface-variant mb-2 font-medium">Request Title</label>
<input className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-body-md focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all placeholder:text-on-surface-variant/30" placeholder="e.g., Annual SaaS Subscription Renewal - AWS" type="text"/>
</div>
<div>
<label className="block text-body-sm text-on-surface-variant mb-2 font-medium">Department</label>
<select className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-body-md focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all appearance-none cursor-pointer">
<option className="bg-surface-container">Select Department</option>
<option className="bg-surface-container">Engineering &amp; DevOps</option>
<option className="bg-surface-container">Marketing &amp; Growth</option>
<option className="bg-surface-container">Human Resources</option>
<option className="bg-surface-container">Sales Operations</option>
</select>
</div>
<div>
<label className="block text-body-sm text-on-surface-variant mb-2 font-medium">Expected Payment Date</label>
<div className="relative">
<input className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-body-md focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all [color-scheme:dark]" type="date"/>
</div>
</div>
</div>
</section>
{/*  Section 2: Request Items  */}
<section className="glass-panel p-8 rounded-xl space-y-6">
<div className="flex justify-between items-center border-b border-white/5 pb-4">
<div className="flex items-center gap-3">
<span className="material-symbols-outlined text-primary" style={{"fontVariationSettings": "\"FILL\" 1"}}>receipt_long</span>
<h3 className="font-headline-md text-body-lg text-on-surface">Line Items</h3>
</div>
<button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-primary transition-all text-body-sm font-medium border border-white/5" >
<span className="material-symbols-outlined text-sm">add</span>
                            Add Item
                        </button>
</div>
<div className="overflow-x-auto">
<table className="w-full text-left border-separate border-spacing-y-3">
<thead>
<tr className="text-label-md text-on-surface-variant">
<th className="px-4 pb-2 font-normal">ITEM NAME</th>
<th className="px-4 pb-2 font-normal w-24 text-center">QTY</th>
<th className="px-4 pb-2 font-normal w-32">UNIT PRICE</th>
<th className="px-4 pb-2 font-normal w-32">TOTAL</th>
<th className="px-4 pb-2 font-normal w-12 text-center"></th>
</tr>
</thead>
<tbody id="items-body">
<tr className="group">
<td className="px-4 py-3 bg-white/5 first:rounded-l-xl border-y border-l border-white/5">
<input className="w-full bg-transparent border-none focus:ring-0 text-body-sm placeholder:text-on-surface-variant/30" type="text" value="Cloud Hosting - Q3 Reserve"/>
</td>
<td className="px-4 py-3 bg-white/5 border-y border-white/5">
<input className="w-full bg-transparent border-none focus:ring-0 text-body-sm text-center" onInput={() => {}} type="number" value="1"/>
</td>
<td className="px-4 py-3 bg-white/5 border-y border-white/5">
<input className="w-full bg-transparent border-none focus:ring-0 text-body-sm" onInput={() => {}} type="number" value="4500"/>
</td>
<td className="px-4 py-3 bg-white/5 border-y border-white/5">
<span className="text-label-md text-primary line-total">$4,500.00</span>
</td>
<td className="px-4 py-3 bg-white/5 last:rounded-r-xl border-y border-r border-white/5 text-center">
<button className="text-on-surface-variant hover:text-status-rejected transition-colors" >
<span className="material-symbols-outlined text-lg">delete</span>
</button>
</td>
</tr>
</tbody>
</table>
</div>
</section>
{/*  Section 3: Summary  */}
<section className="glass-panel p-8 rounded-xl flex flex-col md:flex-row justify-between items-center gap-6">
<div className="space-y-1 text-center md:text-left">
<p className="text-label-md text-on-surface-variant uppercase tracking-widest">Total Estimated Amount</p>
<p className="text-body-sm text-on-surface-variant/60 italic font-body-sm">Prices are inclusive of applicable regional taxes.</p>
</div>
<div className="text-right">
<span className="font-display-lg text-primary drop-shadow-xl" id="grand-total">$4,500.00</span>
</div>
</section>
</div>
</main>
{/*  Footer Action Bar  */}
<footer className="fixed bottom-6 left-1/2 -translate-x-1/2 w-full max-w-4xl px-8 z-50">
<div className="glass-panel p-4 rounded-2xl flex items-center justify-between shadow-2xl">
<button className="px-6 py-2.5 rounded-xl text-body-sm font-medium text-on-surface-variant hover:text-on-surface hover:bg-white/5 transition-all">
                    Cancel
                </button>
<div className="flex items-center gap-4">
<button className="px-6 py-2.5 rounded-xl border border-white/10 text-body-sm font-medium text-on-surface hover:bg-white/5 transition-all">
                        Save as Draft
                    </button>
<button className="primary-gradient px-8 py-2.5 rounded-xl text-body-sm font-bold text-white transition-all scale-100 active:scale-95 flex items-center gap-2">
<span>Submit for Approval</span>
<span className="material-symbols-outlined text-sm">send</span>
</button>
</div>
</div>
</footer>
</div>


    </>
  );
}
