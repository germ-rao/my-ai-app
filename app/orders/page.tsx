'use client';
import { speakNotification } from '../utils/sound';
import { useState, useEffect } from 'react';
import axios from 'axios';
import Link from 'next/link';

// 订单接口定义
interface Order {
  id: number;
  number: string;
  status: number; // 2-待接单，3-待派送，4-派送中，5-已完成，6-已取消
  userId: number;
  userName?: string;
  phone: string;
  address: string;
  orderTime: string;
  amount: number;
  remark?: string;
  orderDetailList?: {
    id: number;
    name: string;
    image: string;
    number: number;
    amount: number;
  }[];
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [status, setStatus] = useState<number | ''>(''); // 筛选状态：空为全部
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  // 详情弹窗
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // 1. 条件分页查询订单列表
  const fetchOrders = async () => {
    setLoading(true);
    const token = localStorage.getItem('token');
    try {
      const params: any = { page, pageSize };
      if (status !== '') params.status = status;

      const res = await axios.get('/api/admin/order/conditionSearch', {
        headers: { token },
        params,
      });

      if (res.data.code === 1) {
        setOrders(res.data.data.records);
        setTotal(res.data.data.total);
      }
    } catch (error) {
      console.error('获取订单列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();

    // 建立 WebSocket 长连接
    const ws = new WebSocket('ws://localhost:8080/ws/100');

    ws.onopen = () => {
      console.log('WebSocket 连接成功');
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 1) {
          speakNotification(`您有新的外卖订单，订单号：${data.orderId || ''}`);
          alert(`【新订单提醒】订单号：${data.orderId || ''}`);
          fetchOrders();
        } else if (data.type === 2) {
          speakNotification('客户催单了，请尽快处理！');
          alert(`【催单提醒】订单号：${data.orderId || ''}`);
        }
      } catch (e) {
        console.log('WS 接收消息:', event.data);
      }
    };

    ws.onerror = (err) => {
      console.error('WebSocket 异常:', err);
    };

    return () => {
      ws.close();
    };
  }, [page, status]);
  // 2. 接单 (状态 2 -> 3)
  const handleConfirmOrder = async (id: number) => {
    const token = localStorage.getItem('token');
    try {
      const res = await axios.put(
        '/api/admin/order/confirm',
        { id },
        { headers: { token } }
      );
      if (res.data.code === 1) {
        alert('接单成功！');
        fetchOrders();
      } else {
        alert(res.data.msg || '接单失败');
      }
    } catch (error) {
      console.error('接单失败:', error);
    }
  };

  // 3. 拒单 (状态 2 -> 6)
  const handleRejectionOrder = async (id: number) => {
    const rejectionReason = prompt('请输入拒单原因：');
    if (!rejectionReason) return;

    const token = localStorage.getItem('token');
    try {
      const res = await axios.put(
        '/api/admin/order/rejection',
        { id, rejectionReason },
        { headers: { token } }
      );
      if (res.data.code === 1) {
        alert('拒单成功');
        fetchOrders();
      } else {
        alert(res.data.msg || '拒单失败');
      }
    } catch (error) {
      console.error('拒单失败:', error);
    }
  };

  // 4. 派送订单 (状态 3 -> 4)
  const handleDeliveryOrder = async (id: number) => {
    const token = localStorage.getItem('token');
    try {
      const res = await axios.put(
        `/api/admin/order/delivery/${id}`,
        {},
        { headers: { token } }
      );
      if (res.data.code === 1) {
        alert('订单开始派送！');
        fetchOrders();
      } else {
        alert(res.data.msg || '派送操作失败');
      }
    } catch (error) {
      console.error('派送失败:', error);
    }
  };

  // 5. 完成订单 (状态 4 -> 5)
  const handleCompleteOrder = async (id: number) => {
    const token = localStorage.getItem('token');
    try {
      const res = await axios.put(
        `/api/admin/order/complete/${id}`,
        {},
        { headers: { token } }
      );
      if (res.data.code === 1) {
        alert('订单已完成！');
        fetchOrders();
      } else {
        alert(res.data.msg || '操作失败');
      }
    } catch (error) {
      console.error('完成订单失败:', error);
    }
  };

  // 6. 查看订单详情
  const handleShowDetail = async (id: number) => {
    const token = localStorage.getItem('token');
    try {
      const res = await axios.get(`/api/admin/order/details/${id}`, {
        headers: { token },
      });
      if (res.data.code === 1) {
        setSelectedOrder(res.data.data);
      }
    } catch (error) {
      console.error('获取订单详情失败:', error);
    }
  };

  // 状态 Tag 转换渲染
  const renderStatusBadge = (s: number) => {
    const map: Record<number, { text: string; style: string }> = {
      2: { text: '待接单', style: 'bg-orange-50 text-orange-600 border-orange-200' },
      3: { text: '待派送', style: 'bg-blue-50 text-blue-600 border-blue-200' },
      4: { text: '派送中', style: 'bg-purple-50 text-purple-600 border-purple-200' },
      5: { text: '已完成', style: 'bg-green-50 text-green-600 border-green-200' },
      6: { text: '已取消', style: 'bg-gray-100 text-gray-500 border-gray-200' },
    };
    const item = map[s] || { text: '未知状态', style: 'bg-gray-100 text-gray-400' };
    return (
      <span className={`px-2.5 py-1 text-xs rounded-full font-medium border ${item.style}`}>
        {item.text}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      {/* 顶部导航 */}
      <div className="flex justify-between items-center mb-6 bg-white p-6 rounded-xl shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">订单管理</h1>
          <p className="text-sm text-gray-500 mt-1">处理实时客户订单及派送状态</p>
        </div>
        <Link
          href="/dashboard"
          className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors"
        >
          ← 返回工作台
        </Link>
      </div>

      {/* 状态筛选 Tab */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {[
          { label: '全部订单', val: '' },
          { label: '待接单', val: 2 },
          { label: '待派送', val: 3 },
          { label: '派送中', val: 4 },
          { label: '已完成', val: 5 },
          { label: '已取消', val: 6 },
        ].map((tab) => (
          <button
            key={tab.label}
            onClick={() => {
              setStatus(tab.val as any);
              setPage(1);
            }}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
              status === tab.val
                ? 'bg-orange-500 text-white shadow-sm'
                : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 订单表格 */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100 text-gray-500 text-sm">
              <th className="p-4">订单号</th>
              <th className="p-4">下单时间</th>
              <th className="p-4">收货人/手机</th>
              <th className="p-4">实付金额</th>
              <th className="p-4">订单状态</th>
              <th className="p-4">操作</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="text-center p-8 text-gray-400">
                  加载订单数据中...
                </td>
              </tr>
            ) : orders.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center p-8 text-gray-400">
                  暂无相关订单
                </td>
              </tr>
            ) : (
              orders.map((order) => (
                <tr key={order.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                  <td className="p-4 font-mono text-sm text-gray-700">{order.number}</td>
                  <td className="p-4 text-sm text-gray-500">{order.orderTime}</td>
                  <td className="p-4 text-sm text-gray-800">
                    <div>{order.userName || '顾客'}</div>
                    <div className="text-xs text-gray-400">{order.phone}</div>
                  </td>
                  <td className="p-4 font-bold text-gray-900">¥{order.amount?.toFixed(2)}</td>
                  <td className="p-4">{renderStatusBadge(order.status)}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleShowDetail(order.id)}
                        className="text-xs px-3 py-1.5 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
                      >
                        详情
                      </button>

                      {/* 待接单按钮 */}
                      {order.status === 2 && (
                        <>
                          <button
                            onClick={() => handleConfirmOrder(order.id)}
                            className="text-xs px-3 py-1.5 rounded-lg bg-orange-500 text-white hover:bg-orange-600 transition-colors"
                          >
                            接单
                          </button>
                          <button
                            onClick={() => handleRejectionOrder(order.id)}
                            className="text-xs px-3 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors"
                          >
                            拒单
                          </button>
                        </>
                      )}

                      {/* 待派送按钮 */}
                      {order.status === 3 && (
                        <button
                          onClick={() => handleDeliveryOrder(order.id)}
                          className="text-xs px-3 py-1.5 rounded-lg bg-blue-500 text-white hover:bg-blue-600 transition-colors"
                        >
                          派送
                        </button>
                      )}

                      {/* 派送中按钮 */}
                      {order.status === 4 && (
                        <button
                          onClick={() => handleCompleteOrder(order.id)}
                          className="text-xs px-3 py-1.5 rounded-lg bg-green-500 text-white hover:bg-green-600 transition-colors"
                        >
                          完成
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* 分页 */}
        <div className="flex justify-between items-center p-4 border-t border-gray-100 text-sm text-gray-500">
          <span>共 {total} 条订单记录</span>
          <div className="flex gap-2 items-center">
            <button
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
              className="px-3 py-1 border rounded hover:bg-gray-50 disabled:opacity-50"
            >
              上一页
            </button>
            <span className="px-3 py-1 font-medium text-gray-700">第 {page} 页</span>
            <button
              disabled={page * pageSize >= total}
              onClick={() => setPage(page + 1)}
              className="px-3 py-1 border rounded hover:bg-gray-50 disabled:opacity-50"
            >
              下一页
            </button>
          </div>
        </div>
      </div>

      {/* 订单详情模态框 */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl relative max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold text-gray-800 mb-4">订单详情</h2>

            <div className="space-y-3 text-sm text-gray-600 border-b border-gray-100 pb-4">
              <div><span className="font-semibold text-gray-800">订单编号：</span>{selectedOrder.number}</div>
              <div><span className="font-semibold text-gray-800">下单时间：</span>{selectedOrder.orderTime}</div>
              <div><span className="font-semibold text-gray-800">配送地址：</span>{selectedOrder.address}</div>
              <div><span className="font-semibold text-gray-800">联系手机：</span>{selectedOrder.phone}</div>
              {selectedOrder.remark && (
                <div><span className="font-semibold text-gray-800">备注信息：</span>{selectedOrder.remark}</div>
              )}
            </div>

            {/* 菜品明细 */}
            <div className="my-4">
              <h3 className="font-semibold text-gray-800 mb-2">菜品清单</h3>
              <div className="space-y-2">
                {selectedOrder.orderDetailList?.map((item) => (
                  <div key={item.id} className="flex justify-between items-center bg-gray-50 p-2.5 rounded-lg text-sm">
                    <div className="flex items-center gap-3">
                      <img src={item.image} alt={item.name} className="w-10 h-10 rounded-md object-cover" />
                      <div>
                        <div className="font-medium text-gray-800">{item.name}</div>
                        <div className="text-xs text-gray-400">x {item.number}</div>
                      </div>
                    </div>
                    <span className="font-semibold text-gray-800">¥{item.amount?.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-between items-center pt-4 border-t border-gray-100">
              <span className="text-lg font-bold text-gray-900">
                合计: ¥{selectedOrder.amount?.toFixed(2)}
              </span>
              <button
                onClick={() => setSelectedOrder(null)}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}