/**
 * @file AdminReportsPage.jsx
 * @description Admin Sales & Financial Reports Page with dynamic Monthly Revenue Bar Chart (Year selector & High Contrast theme) & Top Products Leaderboard.
 */

import React, { useEffect, useState } from "react";
import reportsService from "../../services/reportsService";
import {
  FiBarChart2,
  FiTrendingUp,
  FiPieChart,
  FiAward,
  FiDollarSign,
  FiCheckCircle,
  FiClock,
  FiXCircle,
  FiPackage
} from "react-icons/fi";

const AdminReportsPage = () => {
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [reportData, setReportData] = useState(null);
  const [topProducts, setTopProducts] = useState([]);
  const [distribution, setDistribution] = useState([]);
  const [loading, setLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(false);

  const fetchChartData = async (year) => {
    setChartLoading(true);
    try {
      const revRes = await reportsService.getMonthlyRevenue(year);
      setReportData(revRes.data);
    } catch (err) {
      console.error("Failed to fetch monthly chart:", err);
    } finally {
      setChartLoading(false);
    }
  };

  useEffect(() => {
    const loadReports = async () => {
      setLoading(true);
      try {
        const [revRes, prodRes, distRes] = await Promise.all([
          reportsService.getMonthlyRevenue(selectedYear),
          reportsService.getTopProducts(),
          reportsService.getOrderStatusDistribution(),
        ]);
        setReportData(revRes.data);
        setTopProducts(prodRes.data.topProducts || []);
        setDistribution(distRes.data.distribution || []);
      } catch (err) {
        console.error("Failed to load admin reports:", err);
      } finally {
        setLoading(false);
      }
    };

    loadReports();
  }, []);

  useEffect(() => {
    fetchChartData(selectedYear);
  }, [selectedYear]);

  const monthlySales = reportData?.monthlySales || [];
  const availableYears = reportData?.availableYears || [];
  const maxRevenue = Math.max(...monthlySales.map((s) => s.revenue), 1);
  const totalAnnualSales = monthlySales.reduce((acc, m) => acc + m.revenue, 0);
  const totalAnnualOrders = monthlySales.reduce((acc, m) => acc + m.orderCount, 0);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8 fade-in">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white p-8 rounded-3xl shadow-xl border border-indigo-900/40 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 text-indigo-400 text-xs font-extrabold uppercase tracking-widest mb-1">
            <FiBarChart2 /> Platform Financial Analytics
          </div>
          <h1 className="font-heading font-black text-2xl sm:text-3xl text-white">
            Sales & Revenue Reports
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 font-medium mt-1">
            Visual breakdown of monthly platform growth, top selling products & order status share
          </p>
        </div>
      </div>

      {loading ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-100">
          <div className="spinner mx-auto mb-3"></div>
          <p className="text-slate-500 font-medium text-sm">Generating analytics reports...</p>
        </div>
      ) : (
        <>
          {/* Monthly Revenue Visual Bar Chart Card */}
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-sm space-y-6">
            
            {/* Top Bar with Year Selector */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-heading font-extrabold text-lg text-slate-900 flex items-center gap-2">
                  <FiTrendingUp className="text-indigo-600" /> Monthly Gross Sales Revenue
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Track paid order revenue performance month over month (excluding pending orders)
                </p>
              </div>

              {/* Year Selector Dropdown */}
              <div className="flex items-center gap-2 bg-slate-50 p-1.5 px-3 rounded-2xl border border-slate-200">
                <span className="text-xs font-extrabold text-slate-600">Select Year:</span>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 font-extrabold text-xs text-indigo-700 focus:outline-none cursor-pointer shadow-sm"
                >
                  {availableYears.map((yr) => (
                    <option
                      key={yr.year}
                      value={yr.year}
                      disabled={!yr.hasData && yr.year !== selectedYear}
                      className={!yr.hasData ? "text-slate-400 font-normal" : "text-slate-900 font-bold"}
                    >
                      {yr.year} {!yr.hasData ? "(No Data)" : "✓"}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Bar Chart Container */}
            {chartLoading ? (
              <div className="h-64 flex items-center justify-center">
                <div className="spinner mx-auto"></div>
              </div>
            ) : (
              <div className="space-y-6 pt-2">
                
                {/* CSS Bar Chart Container */}
                <div className="h-72 flex items-end justify-between gap-2 sm:gap-3 border-b border-slate-200 pb-2 px-2 pt-10">
                  {monthlySales.map((item) => {
                    const heightPercent = item.revenue > 0 ? Math.max(12, Math.round((item.revenue / maxRevenue) * 100)) : 6;

                    return (
                      <div key={item.month} className="flex-1 flex flex-col items-center h-full justify-end group relative">
                        
                        {/* Hover Tooltip */}
                        <div className="absolute -top-14 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 text-white text-[11px] font-mono font-bold py-1.5 px-3 rounded-xl pointer-events-none whitespace-nowrap shadow-2xl z-30">
                          <div>{item.month} {selectedYear}</div>
                          <div className="text-emerald-400">₹{item.revenue.toLocaleString("en-IN")}</div>
                          <div className="text-slate-300 text-[10px]">{item.orderCount} paid orders</div>
                        </div>

                        {/* Revenue Value Badge above Bar */}
                        {item.revenue > 0 && (
                          <span className="text-[11px] font-black text-indigo-950 mb-1.5 font-mono bg-indigo-50 px-1.5 py-0.5 rounded-md border border-indigo-100">
                            ₹{item.revenue >= 100000 ? `${(item.revenue / 100000).toFixed(1)}L` : `${(item.revenue / 1000).toFixed(0)}k`}
                          </span>
                        )}

                        {/* Bar Pillar */}
                        <div
                          style={{ height: `${heightPercent}%` }}
                          className={`w-full rounded-t-xl transition-all duration-500 ${
                            item.revenue > 0
                              ? "bg-gradient-to-t from-indigo-700 via-indigo-600 to-indigo-500 border border-indigo-400/40 shadow-lg shadow-indigo-100 hover:from-indigo-600 hover:to-purple-600"
                              : "bg-slate-100 border border-slate-200/60"
                          }`}
                        ></div>

                        {/* X-Axis Label */}
                        <span className={`text-xs font-extrabold mt-2.5 ${item.revenue > 0 ? "text-slate-900" : "text-slate-400"}`}>
                          {item.month}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Footer Stats Summary */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100 text-xs">
                  <div>
                    <span className="text-slate-400 font-bold block uppercase tracking-wider text-[10px]">Total Revenue ({selectedYear})</span>
                    <strong className="font-mono font-black text-slate-900 text-base">₹{totalAnnualSales.toLocaleString("en-IN")}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 font-bold block uppercase tracking-wider text-[10px]">Paid Orders ({selectedYear})</span>
                    <strong className="font-mono font-black text-slate-900 text-base">{totalAnnualOrders} orders</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 font-bold block uppercase tracking-wider text-[10px]">Average Order Value</span>
                    <strong className="font-mono font-black text-indigo-600 text-base">
                      ₹{totalAnnualOrders > 0 ? Math.round(totalAnnualSales / totalAnnualOrders).toLocaleString("en-IN") : 0}
                    </strong>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Grid Layout: Top Products & Order Status Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            
            {/* Top Products Leaderboard */}
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
              <h3 className="font-heading font-extrabold text-lg text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
                <FiAward className="text-amber-500" /> Top Selling Products Leaderboard
              </h3>

              {topProducts.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">No sales data available yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {topProducts.map((prod, index) => (
                    <div key={prod._id || index} className="py-3.5 flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-3">
                        <span className="w-6 h-6 rounded-full bg-slate-100 font-extrabold text-slate-700 text-xs flex items-center justify-center">
                          #{index + 1}
                        </span>
                        <div>
                          <p className="font-heading font-bold text-slate-900 text-sm line-clamp-1">{prod.productName}</p>
                          <p className="text-slate-400 font-medium">{prod.totalQuantitySold} units sold</p>
                        </div>
                      </div>
                      <span className="font-mono font-black text-slate-900 text-sm">
                        ₹{prod.totalRevenue?.toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Order Status Distribution */}
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
              <h3 className="font-heading font-extrabold text-lg text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
                <FiPieChart className="text-purple-600" /> Order Status Distribution
              </h3>

              {distribution.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">No orders found.</p>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  {distribution.map((dist) => (
                    <div key={dist._id} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                        {dist._id} Status
                      </span>
                      <div className="flex items-baseline justify-between">
                        <span className="font-heading font-black text-xl text-slate-900">{dist.count} orders</span>
                        <span className="font-mono font-bold text-xs text-indigo-600">₹{dist.totalValue?.toLocaleString("en-IN")}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminReportsPage;
