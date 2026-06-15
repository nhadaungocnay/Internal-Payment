import React from "react";

export default function CFOBudgetDashboard() {
  return (
    <>
      {/*  TopNavBar  */}
      <header className="fixed top-0 w-full z-50 bg-surface-glass backdrop-blur-md border-b border-border-glass shadow-sm flex items-center justify-between px-gutter h-16">
        <div className="flex items-center gap-8">
          <span className="font-headline-md text-headline-md font-bold text-transparent bg-clip-text bg-gradient-to-r from-gradient-primary-start to-gradient-primary-end">
            Aetheris Finance
          </span>
          <div className="hidden md:flex gap-6 items-center">
            <span className="text-primary font-semibold cursor-pointer transition-transform active:scale-95">
              Dashboard
            </span>
            <span className="text-on-surface-variant hover:text-on-surface cursor-pointer transition-colors">
              Reports
            </span>
            <span className="text-on-surface-variant hover:text-on-surface cursor-pointer transition-colors">
              Forecasting
            </span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="relative bg-white/5 px-4 py-2 rounded-full flex items-center gap-2 border border-white/10 group focus-within:border-primary/50 transition-all">
            <span className="material-symbols-outlined text-on-surface-variant text-body-md">
              search
            </span>
            <input
              className="bg-transparent border-none focus:ring-0 text-body-sm w-48 placeholder:text-outline"
              placeholder="Search transactions..."
              type="text"
            />
          </div>
          <button className="material-symbols-outlined text-on-surface-variant hover:bg-white/5 p-2 rounded-full transition-colors">
            notifications
          </button>
          <button className="material-symbols-outlined text-on-surface-variant hover:bg-white/5 p-2 rounded-full transition-colors">
            chat_bubble
          </button>
          <button className="material-symbols-outlined text-on-surface-variant hover:bg-white/5 p-2 rounded-full transition-colors">
            settings
          </button>
          <div className="h-8 w-8 rounded-full border border-primary/30 overflow-hidden ml-2 cursor-pointer active:scale-95 transition-transform">
            <img
              alt="CFO Profile Avatar"
              className="w-full h-full object-cover"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuDxI8y46fUX5mzRxHabfoqR89F1ocj0KFmx0Hl1VDsELmwAgBSyyb-EXZ7X8wlV7EhxdTyLAVZF7or6okX2y6Qehoehv57gCpHzgyVnMNTkdz8UMZv83POp2ca6eHcGR7uJKxJ9xGMqEJRSBL-M4AJeiY6iRNxiPGAw6LzwSwNd0gjaeMh1Bo4SLoAeAUGbavDRAvq1v16OHhAVEx2-nZs720n_I7CAqMYtYNRtvMqerHKd_zFpm_rGYnOHTyxzKdCl4yGsTiM6-w"
            />
          </div>
        </div>
      </header>
      {/*  SideNavBar  */}
      <aside className="fixed left-0 top-0 h-full w-sidebar-width bg-surface-container-low/70 backdrop-blur-md border-r border-border-glass shadow-xl flex flex-col py-6 z-40 pt-20">
        <div className="px-6 mb-8 flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary to-gradient-primary-end flex items-center justify-center">
            <span
              className="material-symbols-outlined text-white"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              account_balance
            </span>
          </div>
          <div>
            <div className="font-label-md text-label-md text-primary font-bold">
              Marcus V.
            </div>
            <div className="text-[10px] text-on-surface-variant uppercase tracking-widest">
              Chief Financial Officer
            </div>
          </div>
        </div>
        <nav className="flex-1 px-3 flex flex-col gap-1">
          <a
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-white/5 transition-all group"
            href="#"
          >
            <span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">
              dashboard
            </span>
            <span className="font-label-md text-label-md">My Portal</span>
          </a>
          <a
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-white/5 transition-all group"
            href="#"
          >
            <span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">
              fact_check
            </span>
            <span className="font-label-md text-label-md">Approvals</span>
          </a>
          <a
            className="flex items-center gap-3 px-4 py-3 rounded-lg bg-primary/10 text-primary border-r-2 border-primary transition-all group"
            href="#"
          >
            <span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">
              account_balance_wallet
            </span>
            <span className="font-label-md text-label-md">
              Budget Dashboard
            </span>
          </a>
          <a
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-white/5 transition-all group"
            href="#"
          >
            <span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">
              settings
            </span>
            <span className="font-label-md text-label-md">Settings</span>
          </a>
        </nav>
        <div className="px-3 mt-4">
          <button className="w-full bg-gradient-to-r from-gradient-primary-start to-gradient-primary-end py-3 rounded-xl font-bold text-white shadow-[0_0_15px_rgba(99,102,241,0.3)] hover:brightness-110 active:scale-[0.98] transition-all">
            New Request
          </button>
        </div>
        <div className="mt-auto px-3 border-t border-white/5 pt-4">
          <a
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-white/5 transition-all"
            href="#"
          >
            <span className="material-symbols-outlined">help</span>
            <span className="font-label-md text-label-md">Help Center</span>
          </a>
          <a
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-white/5 transition-all"
            href="#"
          >
            <span className="material-symbols-outlined">logout</span>
            <span className="font-label-md text-label-md">Log Out</span>
          </a>
        </div>
      </aside>
      {/*  Main Content Area  */}
      <main className="ml-sidebar-width pt-20 p-gutter min-h-screen">
        {/*  Header & Filters  */}
        <section className="mb-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">
                Financial Overview
              </h1>
              <p className="text-on-surface-variant font-body-sm">
                Real-time budget utilization and approval management
              </p>
            </div>
            <div className="flex items-center gap-2 bg-white/5 p-1 rounded-xl border border-white/10">
              <button className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label-md text-label-md transition-all">
                Live View
              </button>
              <button className="px-4 py-2 rounded-lg text-on-surface-variant hover:bg-white/5 font-label-md text-label-md transition-all">
                Historical
              </button>
            </div>
          </div>
          {/*  Advanced Filters  */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 glass-panel p-4 rounded-xl">
            <div className="flex flex-col gap-1.5">
              <label className="font-label-md text-[10px] text-outline uppercase tracking-wider pl-1">
                Period
              </label>
              <div className="relative">
                <select className="w-full bg-white/5 border-white/10 rounded-lg text-body-sm text-on-surface py-2.5 focus:border-primary focus:ring-0 transition-all appearance-none pr-10 cursor-pointer">
                  <option>Q4 2024</option>
                  <option>Q3 2024</option>
                  <option>Annual 2024</option>
                </select>
                <span className="material-symbols-outlined absolute right-3 top-2.5 pointer-events-none text-on-surface-variant">
                  expand_more
                </span>
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="font-label-md text-[10px] text-outline uppercase tracking-wider pl-1">
                Department
              </label>
              <div className="relative">
                <select className="w-full bg-white/5 border-white/10 rounded-lg text-body-sm text-on-surface py-2.5 focus:border-primary focus:ring-0 transition-all appearance-none pr-10 cursor-pointer">
                  <option>All Departments</option>
                  <option>Engineering</option>
                  <option>Marketing</option>
                  <option>Operations</option>
                </select>
                <span className="material-symbols-outlined absolute right-3 top-2.5 pointer-events-none text-on-surface-variant">
                  expand_more
                </span>
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="font-label-md text-[10px] text-outline uppercase tracking-wider pl-1">
                Approval Tree
              </label>
              <div className="relative">
                <select className="w-full bg-white/5 border-white/10 rounded-lg text-body-sm text-on-surface py-2.5 focus:border-primary focus:ring-0 transition-all appearance-none pr-10 cursor-pointer">
                  <option>Global Finance</option>
                  <option>Regional (EMEA)</option>
                  <option>Regional (APAC)</option>
                </select>
                <span className="material-symbols-outlined absolute right-3 top-2.5 pointer-events-none text-on-surface-variant">
                  expand_more
                </span>
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="font-label-md text-[10px] text-outline uppercase tracking-wider pl-1">
                Status
              </label>
              <div className="relative">
                <select className="w-full bg-white/5 border-white/10 rounded-lg text-body-sm text-on-surface py-2.5 focus:border-primary focus:ring-0 transition-all appearance-none pr-10 cursor-pointer">
                  <option>All Statuses</option>
                  <option>Approved</option>
                  <option>Pending</option>
                  <option>Rejected</option>
                </select>
                <span className="material-symbols-outlined absolute right-3 top-2.5 pointer-events-none text-on-surface-variant">
                  expand_more
                </span>
              </div>
            </div>
          </div>
        </section>
        {/*  Top-level KPIs  */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/*  KPI 1  */}
          <div className="glass-panel p-6 rounded-xl relative overflow-hidden group hover:scale-[1.02] transition-all cursor-default">
            <div className="absolute -right-4 -top-4 w-24 h-24 bg-primary/10 blur-3xl group-hover:bg-primary/20 transition-all"></div>
            <div className="flex items-center justify-between mb-4">
              <span className="font-label-md text-label-md text-on-surface-variant">
                Total Budget
              </span>
              <span className="material-symbols-outlined text-primary">
                account_balance
              </span>
            </div>
            <div className="font-headline-lg text-headline-lg mb-2 text-white">
              $4.2M
            </div>
            <div className="flex items-center gap-2">
              <span className="text-status-approved text-label-md font-bold flex items-center">
                <span className="material-symbols-outlined text-sm">
                  trending_up
                </span>{" "}
                +12%
              </span>
              <span className="text-outline text-[10px] uppercase tracking-wider">
                vs LY
              </span>
            </div>
          </div>
          {/*  KPI 2  */}
          <div className="glass-panel p-6 rounded-xl relative overflow-hidden group hover:scale-[1.02] transition-all cursor-default">
            <div className="absolute -right-4 -top-4 w-24 h-24 bg-secondary/10 blur-3xl group-hover:bg-secondary/20 transition-all"></div>
            <div className="flex items-center justify-between mb-4">
              <span className="font-label-md text-label-md text-on-surface-variant">
                Actual Spent
              </span>
              <span className="material-symbols-outlined text-secondary">
                payments
              </span>
            </div>
            <div className="font-headline-lg text-headline-lg mb-2 text-white">
              $2.1M
            </div>
            <div className="flex items-center gap-2">
              <div className="h-1.5 flex-1 bg-white/10 rounded-full overflow-hidden">
                <div className="h-full bg-secondary w-1/2 shadow-[0_0_8px_#89ceff]"></div>
              </div>
              <span className="text-on-surface-variant text-label-md">50%</span>
            </div>
          </div>
          {/*  KPI 3  */}
          <div className="glass-panel p-6 rounded-xl relative overflow-hidden group hover:scale-[1.02] transition-all cursor-default">
            <div className="absolute -right-4 -top-4 w-24 h-24 bg-tertiary/10 blur-3xl group-hover:bg-tertiary/20 transition-all"></div>
            <div className="flex items-center justify-between mb-4">
              <span className="font-label-md text-label-md text-on-surface-variant">
                Committed (Hold)
              </span>
              <span className="material-symbols-outlined text-tertiary">
                lock
              </span>
            </div>
            <div className="font-headline-lg text-headline-lg mb-2 text-white">
              $840K
            </div>
            <span className="text-on-surface-variant text-[10px] uppercase tracking-wider">
              Reserved for Q4 Expansion
            </span>
          </div>
          {/*  KPI 4  */}
          <div className="glass-panel p-6 rounded-xl border-l-4 border-l-status-rejected relative overflow-hidden group hover:scale-[1.02] transition-all cursor-default">
            <div className="absolute -right-4 -top-4 w-24 h-24 bg-status-rejected/10 blur-3xl group-hover:bg-status-rejected/20 transition-all"></div>
            <div className="flex items-center justify-between mb-4">
              <span className="font-label-md text-label-md text-on-surface-variant">
                Real Remaining
              </span>
              <span className="material-symbols-outlined text-status-rejected">
                warning
              </span>
            </div>
            <div className="font-headline-lg text-headline-lg mb-2 text-white">
              $1.26M
            </div>
            <div className="flex items-center gap-2">
              <span className="text-status-rejected text-label-md font-bold uppercase">
                Alert: Tight on OpEx
              </span>
            </div>
          </div>
        </section>
        {/*  Main Content Grid  */}
        <section className="grid grid-cols-12 gap-6">
          {/*  Widget 1: Budget Distribution (Donut Chart)  */}
          <div className="col-span-12 lg:col-span-4 glass-panel p-6 rounded-xl flex flex-col">
            <h3 className="font-headline-md text-headline-md mb-6 text-on-surface">
              Budget Distribution
            </h3>
            <div className="flex-1 flex flex-col items-center justify-center relative py-8">
              <div
                className="w-[160px] h-[160px] rounded-full flex items-center justify-center relative"
                style={{
                  background:
                    "conic-gradient(rgb(192, 193, 255) 0%, rgb(192, 193, 255) 42%, rgb(168, 85, 247) 42%, rgb(168, 85, 247) 70%, rgb(14, 165, 233) 70%, rgb(14, 165, 233) 88%, rgb(70, 69, 84) 88%, rgb(70, 69, 84) 100%)",
                }}
              >
                <div className="w-[120px] h-[120px] rounded-full bg-surface flex items-center justify-center">
                  <div className="text-center">
                    <div className="text-label-md text-outline">Total</div>
                    <div className="text-headline-md font-bold">100%</div>
                  </div>
                </div>
              </div>
            </div>
            <div className="space-y-3 mt-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-primary"></span>
                  <span className="text-body-sm text-on-surface-variant">
                    Engineering
                  </span>
                </div>
                <span className="text-on-surface font-bold">42%</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-gradient-primary-end"></span>
                  <span className="text-body-sm text-on-surface-variant">
                    Marketing
                  </span>
                </div>
                <span className="text-on-surface font-bold">28%</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-secondary-container"></span>
                  <span className="text-body-sm text-on-surface-variant">
                    Operations
                  </span>
                </div>
                <span className="text-on-surface font-bold">18%</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-white/20"></span>
                  <span className="text-body-sm text-on-surface-variant">
                    Sales
                  </span>
                </div>
                <span className="text-on-surface font-bold">12%</span>
              </div>
            </div>
          </div>
          {/*  Widget 2: Spending Trend (Line Chart)  */}
          <div
            className="col-span-12 lg:col-span-8 glass-panel p-6 rounded-xl"
            style={{ borderColor: "rgba(255, 255, 255, 0.1)" }}
          >
            <div className="flex items-center justify-between mb-8">
              <h3 className="font-headline-md text-headline-md text-on-surface">
                Spending Trend
              </h3>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-primary"></span>
                  <span className="text-[10px] text-outline uppercase tracking-wider">
                    Actual
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full border border-primary"></span>
                  <span className="text-[10px] text-outline uppercase tracking-wider">
                    Projected
                  </span>
                </div>
              </div>
            </div>
            <div className="h-64 w-full relative">
              {/*  Simple SVG Line Chart Mock  */}
              <svg
                className="w-full h-full"
                preserveAspectRatio="none"
                viewBox="0 0 400 100"
              >
                {/*  Grid Lines  */}
                <line
                  stroke="rgba(255,255,255,0.05)"
                  strokeWidth="0.5"
                  x1="0"
                  x2="400"
                  y1="20"
                  y2="20"
                ></line>
                <line
                  stroke="rgba(255,255,255,0.05)"
                  strokeWidth="0.5"
                  x1="0"
                  x2="400"
                  y1="50"
                  y2="50"
                ></line>
                <line
                  stroke="rgba(255,255,255,0.05)"
                  strokeWidth="0.5"
                  x1="0"
                  x2="400"
                  y1="80"
                  y2="80"
                ></line>
                {/*  Projected Path  */}
                <path
                  d="M0 80 L50 75 L100 60 L150 55 L200 45 L250 40 L300 30 L350 25 L400 15"
                  fill="none"
                  stroke="rgba(99,102,241,0.2)"
                  strokeDasharray="4"
                  strokeWidth="2"
                />
                {/*  Actual Path  */}
                <path
                  d="M0 80 L50 72 L100 68 L150 52 L200 48 L250 50 L300 55"
                  fill="none"
                  stroke="#6366f1"
                  strokeWidth="3"
                />
                {/*  Actual Area Gradient  */}
                <path
                  d="M0 80 L50 72 L100 68 L150 52 L200 48 L250 50 L300 55 V100 H0 Z"
                  fill="url(#lineGradient)"
                />
                <defs>
                  <linearGradient id="lineGradient" x1="0" x2="0" y1="0" y2="1">
                    <stop
                      offset="0%"
                      stopColor="#6366f1"
                      stopOpacity="0.2"
                    ></stop>
                    <stop
                      offset="100%"
                      stopColor="#6366f1"
                      stopOpacity="0"
                    ></stop>
                  </linearGradient>
                </defs>
              </svg>
              {/*  X Axis Labels  */}
              <div className="flex justify-between mt-4 text-[10px] text-outline uppercase font-label-md">
                <span className="">Oct 01</span>
                <span className="">Oct 15</span>
                <span className="">Nov 01</span>
                <span className="">Nov 15</span>
                <span className="">Dec 01</span>
                <span className="">Dec 15</span>
              </div>
            </div>
          </div>
          {/*  Widget 3: Critical Budgets (Red Alert)  */}
          <div
            className="col-span-12 lg:col-span-5 glass-panel p-6 rounded-xl"
            style={{ borderColor: "rgba(255, 255, 255, 0.1)" }}
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-headline-md text-headline-md text-on-surface">
                Critical Budgets
              </h3>
              <span className="px-2 py-1 bg-status-rejected/10 text-status-rejected text-label-md rounded border border-status-rejected/20 font-bold uppercase">
                2 Alerts
              </span>
            </div>
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-status-rejected/5 border border-status-rejected/10 group hover:bg-status-rejected/10 transition-all cursor-pointer">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-body-md font-semibold text-white">
                    Cloud Infrastructure
                  </span>
                  <span className="text-status-rejected font-label-md">
                    92% Burn
                  </span>
                </div>
                <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                  <div className="h-full bg-status-rejected w-[92%] shadow-[0_0_10px_rgba(244,63,94,0.5)]"></div>
                </div>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-body-sm text-on-surface-variant">
                    $2.4M of $2.6M used
                  </span>
                  <span className="material-symbols-outlined text-status-rejected text-lg animate-pulse">
                    report
                  </span>
                </div>
              </div>
              <div className="p-4 rounded-xl bg-status-rejected/5 border border-status-rejected/10 group hover:bg-status-rejected/10 transition-all cursor-pointer">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-body-md font-semibold text-white">
                    R&amp;D Lab Equipment
                  </span>
                  <span className="text-status-rejected font-label-md">
                    88% Burn
                  </span>
                </div>
                <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                  <div className="h-full bg-status-rejected w-[88%] shadow-[0_0_10px_rgba(244,63,94,0.5)]"></div>
                </div>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-body-sm text-on-surface-variant">
                    $440K of $500K used
                  </span>
                  <span className="material-symbols-outlined text-status-rejected text-lg">
                    priority_high
                  </span>
                </div>
              </div>
              <div className="p-4 rounded-xl bg-white/5 border border-white/5 opacity-50">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-body-md font-semibold text-on-surface-variant">
                    Server Maintenance
                  </span>
                  <span className="text-on-surface-variant font-label-md">
                    74% Burn
                  </span>
                </div>
                <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                  <div className="h-full bg-primary/40 w-[74%]"></div>
                </div>
              </div>
            </div>
          </div>
          {/*  Widget 4: Quick Approvals  */}
          <div
            className="col-span-12 lg:col-span-7 glass-panel rounded-xl overflow-hidden flex flex-col"
            style={{ borderColor: "rgba(255, 255, 255, 0.1)" }}
          >
            <div className="p-6 pb-2">
              <h3 className="font-headline-md text-headline-md text-on-surface mb-1">
                Quick Approvals
              </h3>
              <p className="text-on-surface-variant text-body-sm mb-4">
                Pending budget reallocation requests
              </p>
            </div>
            <div className="overflow-x-auto custom-scrollbar flex-1">
              <table className="w-full text-left">
                <thead className="bg-white/5 border-y border-white/10">
                  <tr>
                    <th className="px-6 py-3 font-label-md text-label-md text-outline uppercase tracking-wider">
                      Request ID
                    </th>
                    <th className="px-6 py-3 font-label-md text-label-md text-outline uppercase tracking-wider">
                      Amount
                    </th>
                    <th className="px-6 py-3 font-label-md text-label-md text-outline uppercase tracking-wider">
                      Reason
                    </th>
                    <th className="px-6 py-3 font-label-md text-label-md text-outline uppercase tracking-wider text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  <tr className="hover:bg-white/5 transition-colors group">
                    <td className="px-6 py-4 font-label-md text-label-md text-primary">
                      #TR-8902
                    </td>
                    <td className="px-6 py-4 text-white font-bold">$12,400</td>
                    <td className="px-6 py-4 text-body-sm text-on-surface-variant">
                      Marketing → Eng Hardware
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button className="approve-btn w-8 h-8 rounded-lg flex items-center justify-center transition-all border border-status-approved/20 text-on-surface-variant">
                          <span className="material-symbols-outlined text-xl">
                            check
                          </span>
                        </button>
                        <button className="reject-btn w-8 h-8 rounded-lg flex items-center justify-center transition-all border border-status-rejected/20 text-on-surface-variant">
                          <span className="material-symbols-outlined text-xl">
                            close
                          </span>
                        </button>
                      </div>
                    </td>
                  </tr>
                  <tr className="hover:bg-white/5 transition-colors group">
                    <td className="px-6 py-4 font-label-md text-label-md text-primary">
                      #TR-8915
                    </td>
                    <td className="px-6 py-4 text-white font-bold">$4,500</td>
                    <td className="px-6 py-4 text-body-sm text-on-surface-variant">
                      SaaS Subscription Renewal
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button className="approve-btn w-8 h-8 rounded-lg flex items-center justify-center transition-all border border-status-approved/20 text-on-surface-variant">
                          <span className="material-symbols-outlined text-xl">
                            check
                          </span>
                        </button>
                        <button className="reject-btn w-8 h-8 rounded-lg flex items-center justify-center transition-all border border-status-rejected/20 text-on-surface-variant">
                          <span className="material-symbols-outlined text-xl">
                            close
                          </span>
                        </button>
                      </div>
                    </td>
                  </tr>
                  <tr className="hover:bg-white/5 transition-colors group">
                    <td className="px-6 py-4 font-label-md text-label-md text-primary">
                      #TR-9004
                    </td>
                    <td className="px-6 py-4 text-white font-bold">$85,000</td>
                    <td className="px-6 py-4 text-body-sm text-on-surface-variant">
                      Emergency Server Cluster
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button className="approve-btn w-8 h-8 rounded-lg flex items-center justify-center transition-all border border-status-approved/20 text-on-surface-variant">
                          <span className="material-symbols-outlined text-xl">
                            check
                          </span>
                        </button>
                        <button className="reject-btn w-8 h-8 rounded-lg flex items-center justify-center transition-all border border-status-rejected/20 text-on-surface-variant">
                          <span className="material-symbols-outlined text-xl">
                            close
                          </span>
                        </button>
                      </div>
                    </td>
                  </tr>
                  <tr className="hover:bg-white/5 transition-colors group">
                    <td className="px-6 py-4 font-label-md text-label-md text-primary">
                      #TR-9011
                    </td>
                    <td className="px-6 py-4 text-white font-bold">$1,200</td>
                    <td className="px-6 py-4 text-body-sm text-on-surface-variant">
                      Travel Expenses (Offsite)
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button className="approve-btn w-8 h-8 rounded-lg flex items-center justify-center transition-all border border-status-approved/20 text-on-surface-variant">
                          <span className="material-symbols-outlined text-xl">
                            check
                          </span>
                        </button>
                        <button className="reject-btn w-8 h-8 rounded-lg flex items-center justify-center transition-all border border-status-rejected/20 text-on-surface-variant">
                          <span className="material-symbols-outlined text-xl">
                            close
                          </span>
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="p-4 border-t border-white/5 flex items-center justify-center">
              <button className="text-primary font-label-md text-label-md hover:underline transition-all">
                View All 14 Pending Requests
              </button>
            </div>
          </div>
        </section>
      </main>
      {/*  Background Decoration  */}
      <div className="fixed top-0 left-0 w-full h-full pointer-events-none -z-10 overflow-hidden">
        <div className="absolute top-[10%] right-[10%] w-[400px] h-[400px] bg-primary/5 blur-[120px] rounded-full"></div>
        <div className="absolute bottom-[10%] left-[20%] w-[600px] h-[600px] bg-gradient-primary-end/5 blur-[150px] rounded-full"></div>
      </div>
    </>
  );
}
