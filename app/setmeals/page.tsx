'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import Link from 'next/link';

interface Setmeal {
  id: number;
  name: string;
  categoryId: number;
  categoryName: string;
  price: number;
  image: string;
  status: number; // 1-起售，0-停售
  updateTime: string;
  description?: string;
}

export default function SetmealsPage() {
  const [setmeals, setSetmeals] = useState<Setmeal[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  // 1. 获取套餐分页列表
  const fetchSetmeals = async () => {
    setLoading(true);
    const token = localStorage.getItem('token');
    try {
      const res = await axios.get('/api/admin/setmeal/page', {
        headers: { token },
        params: { page, pageSize },
      });

      if (res.data.code === 1) {
        setSetmeals(res.data.data.records);
        setTotal(res.data.data.total);
        setSelectedIds([]);
      }
    } catch (error) {
      console.error('获取套餐列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSetmeals();
  }, [page]);

  // 2. 套餐起售 / 停售切换
  const handleStatusChange = async (id: number, currentStatus: number) => {
    const newStatus = currentStatus === 1 ? 0 : 1;
    const actionText = newStatus === 1 ? '起售' : '停售';
    if (!confirm(`确定要${actionText}该套餐吗？`)) return;

    const token = localStorage.getItem('token');
    try {
      const res = await axios.post(
        `/api/admin/setmeal/status/${newStatus}?id=${id}`,
        {},
        { headers: { token } }
      );
      if (res.data.code === 1) {
        alert(`${actionText}成功！`);
        fetchSetmeals();
      } else {
        alert(res.data.msg || `${actionText}失败`);
      }
    } catch (error) {
      console.error('修改套餐状态失败:', error);
      alert('网络异常，修改失败');
    }
  };

  // 3. 多选框逻辑
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(setmeals.map((s) => s.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectOne = (id: number) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  // 4. 删除套餐（单条 / 批量）
  const handleDelete = async (idsToDelete: number[]) => {
    if (idsToDelete.length === 0) return;
    const confirmMsg =
      idsToDelete.length === 1
        ? '确定要删除该套餐吗？'
        : `确定要批量删除选中的 ${idsToDelete.length} 项套餐吗？`;

    if (!confirm(confirmMsg)) return;

    const token = localStorage.getItem('token');
    try {
      const idsParam = idsToDelete.join(',');
      const res = await axios.delete(`/api/admin/setmeal?ids=${idsParam}`, {
        headers: { token },
      });

      if (res.data.code === 1) {
        alert('删除套餐成功！');
        fetchSetmeals();
      } else {
        alert(res.data.msg || '删除失败');
      }
    } catch (error) {
      console.error('删除套餐失败:', error);
      alert('删除失败，请检查该套餐是否处于起售状态');
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      {/* 顶部导航 */}
      <div className="flex justify-between items-center mb-6 bg-white p-6 rounded-xl shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">套餐管理</h1>
          <p className="text-sm text-gray-500 mt-1">管理店铺内的组合套餐、价格及售卖状态</p>
        </div>
        <div className="flex gap-4">
          <Link
            href="/dashboard"
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors"
          >
            ← 返回工作台
          </Link>

          {selectedIds.length > 0 && (
            <button
              onClick={() => handleDelete(selectedIds)}
              className="px-4 py-2 bg-red-500 text-white rounded-lg text-sm font-medium hover:bg-red-600 transition-colors"
            >
              批量删除 ({selectedIds.length})
            </button>
          )}
        </div>
      </div>

      {/* 套餐数据表格 */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100 text-gray-500 text-sm">
              <th className="p-4 w-12 text-center">
                <input
                  type="checkbox"
                  className="w-4 h-4 rounded text-purple-500 focus:ring-purple-400 cursor-pointer"
                  checked={setmeals.length > 0 && selectedIds.length === setmeals.length}
                  onChange={handleSelectAll}
                />
              </th>
              <th className="p-4">套餐图片</th>
              <th className="p-4">套餐名称</th>
              <th className="p-4">所属分类</th>
              <th className="p-4">套餐售价</th>
              <th className="p-4">售卖状态</th>
              <th className="p-4">最后操作时间</th>
              <th className="p-4">操作</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} className="text-center p-8 text-gray-400">
                  数据加载中...
                </td>
              </tr>
            ) : setmeals.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center p-8 text-gray-400">
                  暂无套餐数据
                </td>
              </tr>
            ) : (
              setmeals.map((item) => (
                <tr key={item.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                  <td className="p-4 text-center">
                    <input
                      type="checkbox"
                      className="w-4 h-4 rounded text-purple-500 focus:ring-purple-400 cursor-pointer"
                      checked={selectedIds.includes(item.id)}
                      onChange={() => handleSelectOne(item.id)}
                    />
                  </td>
                  <td className="p-4">
                    <img
                      src={item.image || 'https://via.placeholder.com/50'}
                      alt={item.name}
                      className="w-12 h-12 rounded-lg object-cover bg-gray-100"
                    />
                  </td>
                  <td className="p-4 font-medium text-gray-800">{item.name}</td>
                  <td className="p-4 text-gray-600">{item.categoryName || '套餐分类'}</td>
                  <td className="p-4 font-semibold text-gray-900">¥{item.price?.toFixed(2)}</td>
                  <td className="p-4">
                    <span
                      className={`px-2.5 py-1 text-xs rounded-full font-medium ${
                        item.status === 1
                          ? 'bg-green-50 text-green-600 border border-green-200'
                          : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {item.status === 1 ? '起售' : '停售'}
                    </span>
                  </td>
                  <td className="p-4 text-sm text-gray-400">{item.updateTime}</td>
                  <td className="p-4 flex items-center gap-2">
                    <button
                      onClick={() => handleStatusChange(item.id, item.status)}
                      className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors ${
                        item.status === 1
                          ? 'bg-red-50 text-red-600 hover:bg-red-100'
                          : 'bg-green-50 text-green-600 hover:bg-green-100'
                      }`}
                    >
                      {item.status === 1 ? '停售' : '起售'}
                    </button>
                    <button
                      onClick={() => handleDelete([item.id])}
                      className="text-xs px-3 py-1.5 rounded-lg font-medium bg-gray-100 text-gray-600 hover:bg-red-50 hover:text-red-600 transition-colors"
                    >
                      删除
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* 分页 */}
        <div className="flex justify-between items-center p-4 border-t border-gray-100 text-sm text-gray-500">
          <span>共 {total} 条套餐记录</span>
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
    </div>
  );
}