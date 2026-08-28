'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import Link from 'next/link';
import ReactECharts from 'echarts-for-react';

interface WorkData {
  todayOrderCount: number;
  todayTurnover: number;
  waitingOrders: number;
  deliveringOrders: number;
}

export default function DashboardPage() {
  const [workData, setWorkData] = useState<WorkData>({
    todayOrderCount: 0,
    todayTurnover: 0,
    waitingOrders: 0,
    deliveringOrders: 0,
  });
  const [loading, setLoading] = useState(true);

  // 折线图数据
  const [trendData, setTrendData] = useState<{ dates: string[]; values: number[] }>({
    dates: [],
    values: [],
  });

  // 1. 获取工作台概览数据
  const fetchOverviewData = async () => {
    const token = localStorage.getItem('token');
    try {
      const res = await axios.get('/api/admin/workspace/overviewData', {
        headers: { token },
      });
      if (res.data.code === 1) {
        setWorkData(res.data.data);
      }
    } catch (error) {
      console.error('获取工作台数据失败:', error);
    }
  };

  // 2. 获取营业额统计趋势
  const fetchTurnoverReport = async () => {
    const token = localStorage.getItem('token');
    try {
      // 默认查询近 7 天数据
      const endDate = new Date().toISOString().split('T')[0];
      const startDate = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split('T')[0];

      const res = await axios.get('/api/admin/report/turnoverStatistics', {
        headers: { token },
        params: { begin: startDate, end: endDate },
      });

      if (res.data.code === 1 && res.data.data) {
        const dateList = res.data.data.dateList?.split(',') || [];
        const turnoverList =
          res.data.data.turnoverList?.split(',').map((v: string) => Number(v)) || [];
        setTrendData({ dates: dateList, values: turnoverList });
      }
    } catch (error) {
      console.error('获取营业额报表失败:', error);
      // fallback 演示数据
      setTrendData({
        dates: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
        values: [1200, 2100, 1800, 3200, 2900, 4500, 3800],
      });
    }
  };

  useEffect(() => {
    Promise.all([fetchOverviewData(), fetchTurnoverReport()]).finally(() =>
      setLoading(false)
    );
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    window.location.href = '/login';
  };

  // ECharts 折线图配置
  const getLineOption = () => ({
    title: {
      text: '近 7 天营业额趋势 (元)',
      textStyle: { fontSize: 16, color: '#374151', fontWeight: 'bold' },
    },
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: trendData.dates,
      axisLine: { lineStyle: { color: '#9CA3AF' } },
    },
    yAxis: {
      type: 'value',
      axisLine: { lineStyle: { color: '#9CA3AF' } },
      splitLine: { lineStyle: { color: '#F3F4F6' } },
    },
    series: [
      {
        name: '营业额',
        type: 'line',
        smooth: true,
        data: trendData.values,
        itemStyle: { color: '#F97316' },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(249, 115, 22, 0.35)' },
              { offset: 1, color: 'rgba(249, 115, 22, 0.0)' },
            ],
          },
        },
      },
    ],
  });

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      {/* 顶部 Header */}
      <div className="flex justify-between items-center mb-8 bg-white p-6 rounded-xl shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">商家运营工作台</h1>
          <p className="text-sm text-gray-500 mt-1">苍穹外卖管理后台实时概览</p>
        </div>

        {/* 右侧导航与操作 */}
        <div className="flex items-center gap-3">
          <Link
            href="/orders"
            className="bg-blue-50 hover:bg-blue-100 text-blue-600 border border-blue-200 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            订单管理 →
          </Link>
          <Link
            href="/dishes"
            className="bg-orange-50 hover:bg-orange-100 text-orange-600 border border-orange-200 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            菜品管理 →
          </Link>
          <Link
            href="/setmeals"
            className="bg-purple-50 hover:bg-purple-100 text-purple-600 border border-purple-200 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            套餐管理 →
          </Link>
          <button
            onClick={handleLogout}
            className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            退出登录
          </button>
        </div>
      </div>

      {/* 数据概览卡片列表 */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="text-gray-400 text-sm font-medium mb-2">今日总订单数</div>
          <div className="text-3xl font-bold text-gray-800">
            {loading ? '...' : workData.todayOrderCount}
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="text-gray-400 text-sm font-medium mb-2">今日销售额</div>
          <div className="text-3xl font-bold text-orange-500">
            ¥ {loading ? '...' : workData.todayTurnover?.toFixed(2)}
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="text-gray-400 text-sm font-medium mb-2">待接单</div>
          <div className="text-3xl font-bold text-blue-600">
            {loading ? '...' : workData.waitingOrders}
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="text-gray-400 text-sm font-medium mb-2">派送中</div>
          <div className="text-3xl font-bold text-green-600">
            {loading ? '...' : workData.deliveringOrders}
          </div>
        </div>
      </div>

      {/* ECharts 图表展示 */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <ReactECharts option={getLineOption()} style={{ height: '360px', width: '100%' }} />
      </div>
    </div>
  );
}