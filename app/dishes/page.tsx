'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import Link from 'next/link';

interface Dish {
  id: number;
  name: string;
  categoryId: number;
  categoryName: string;
  price: number;
  image: string;
  status: number;
  updateTime: string;
  description?: string;
}

interface Category {
  id: number;
  name: string;
}

export default function DishesPage() {
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  // 弹窗与表单状态
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null); // null 代表新增，有 ID 代表修改
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    categoryId: '',
    price: '',
    image: '',
    description: '',
  });

  // 1. 获取菜品分页列表
  const fetchDishes = async () => {
    setLoading(true);
    const token = localStorage.getItem('token');
    try {
      const res = await axios.get('/api/admin/dish/page', {
        headers: { token },
        params: { page, pageSize },
      });

      if (res.data.code === 1) {
        setDishes(res.data.data.records);
        setTotal(res.data.data.total);
        setSelectedIds([]);
      }
    } catch (error) {
      console.error('获取菜品列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  // 2. 获取分类列表
  const fetchCategories = async () => {
    const token = localStorage.getItem('token');
    try {
      const res = await axios.get('/api/admin/category/list?type=1', {
        headers: { token },
      });
      if (res.data.code === 1) {
        setCategories(res.data.data);
      }
    } catch (error) {
      console.error('获取分类失败:', error);
    }
  };

  useEffect(() => {
    fetchDishes();
    fetchCategories();
  }, [page]);

  // 3. 打开新增弹窗
  const handleOpenAddModal = () => {
    setEditingId(null);
    setFormData({ name: '', categoryId: '', price: '', image: '', description: '' });
    setIsModalOpen(true);
  };

  // 4. 打开编辑弹窗并回显数据
  const handleOpenEditModal = async (id: number) => {
    setEditingId(id);
    const token = localStorage.getItem('token');
    try {
      const res = await axios.get(`/api/admin/dish/${id}`, {
        headers: { token },
      });

      if (res.data.code === 1) {
        const dishData = res.data.data;
        setFormData({
          name: dishData.name || '',
          categoryId: String(dishData.categoryId || ''),
          price: String(dishData.price || ''),
          image: dishData.image || '',
          description: dishData.description || '',
        });
        setIsModalOpen(true);
      } else {
        alert(res.data.msg || '获取菜品详情失败');
      }
    } catch (error) {
      console.error('获取菜品详情失败:', error);
      alert('获取菜品详情失败');
    }
  };

  // 5. 修改状态
  const handleStatusChange = async (id: number, currentStatus: number) => {
    const newStatus = currentStatus === 1 ? 0 : 1;
    const actionText = newStatus === 1 ? '起售' : '停售';
    if (!confirm(`确定要${actionText}该菜品吗？`)) return;

    const token = localStorage.getItem('token');
    try {
      const res = await axios.post(
        `/api/admin/dish/status/${newStatus}?id=${id}`,
        {},
        { headers: { token } }
      );
      if (res.data.code === 1) {
        alert(`${actionText}成功！`);
        fetchDishes();
      } else {
        alert(res.data.msg || `${actionText}失败`);
      }
    } catch (error) {
      console.error('修改状态失败:', error);
      alert('网络异常，修改失败');
    }
  };

  // 6. 多选逻辑
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(dishes.map((d) => d.id));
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

  // 7. 删除逻辑
  const handleDelete = async (idsToDelete: number[]) => {
    if (idsToDelete.length === 0) return;
    const confirmMsg =
      idsToDelete.length === 1
        ? '确定要删除该菜品吗？'
        : `确定要批量删除选中的 ${idsToDelete.length} 项菜品吗？`;

    if (!confirm(confirmMsg)) return;

    const token = localStorage.getItem('token');
    try {
      const idsParam = idsToDelete.join(',');
      const res = await axios.delete(`/api/admin/dish?ids=${idsParam}`, {
        headers: { token },
      });
      if (res.data.code === 1) {
        alert('删除成功！');
        fetchDishes();
      } else {
        alert(res.data.msg || '删除失败');
      }
    } catch (error) {
      console.error('删除菜品失败:', error);
      alert('删除失败，请检查该菜品是否处于起售状态或已被关联');
    }
  };

  // 8. 图片上传逻辑
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const uploadData = new FormData();
    uploadData.append('file', file);

    const token = localStorage.getItem('token');
    try {
      const res = await axios.post('/api/admin/common/upload', uploadData, {
        headers: {
          token,
          'Content-Type': 'multipart/form-data',
        },
      });

      if (res.data.code === 1) {
        setFormData((prev) => ({ ...prev, image: res.data.data }));
      } else {
        alert(res.data.msg || '图片上传失败');
      }
    } catch (error) {
      console.error('上传图片失败:', error);
      alert('图片上传失败');
    }
  };

  // 9. 提交表单（支持新增和修改）
  const handleSubmitDish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.categoryId || !formData.price || !formData.image) {
      alert('请完整填写菜品名称、分类、价格并上传图片！');
      return;
    }

    setSubmitting(true);
    const token = localStorage.getItem('token');

    // 构造请求 body
    const payload: any = {
      name: formData.name,
      categoryId: Number(formData.categoryId),
      price: Number(formData.price),
      image: formData.image,
      description: formData.description,
      flavors: [],
    };

    try {
      let res;
      if (editingId) {
        // 编辑修改逻辑 PUT
        payload.id = editingId;
        res = await axios.put('/api/admin/dish', payload, { headers: { token } });
      } else {
        // 新增逻辑 POST
        payload.status = 1;
        res = await axios.post('/api/admin/dish', payload, { headers: { token } });
      }

      if (res.data.code === 1) {
        alert(editingId ? '修改菜品成功！' : '新增菜品成功！');
        setIsModalOpen(false);
        fetchDishes();
      } else {
        alert(res.data.msg || '操作失败');
      }
    } catch (error) {
      console.error('提交失败:', error);
      alert('提交失败，请重试');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      {/* 顶部导航 */}
      <div className="flex justify-between items-center mb-6 bg-white p-6 rounded-xl shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">菜品管理</h1>
          <p className="text-sm text-gray-500 mt-1">管理店铺内所有的菜品、价格及售卖状态</p>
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

          <button
            onClick={handleOpenAddModal}
            className="px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-medium hover:bg-orange-600 transition-colors"
          >
            + 新增菜品
          </button>
        </div>
      </div>

      {/* 菜品数据表格 */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100 text-gray-500 text-sm">
              <th className="p-4 w-12 text-center">
                <input
                  type="checkbox"
                  className="w-4 h-4 rounded text-orange-500 focus:ring-orange-400 cursor-pointer"
                  checked={dishes.length > 0 && selectedIds.length === dishes.length}
                  onChange={handleSelectAll}
                />
              </th>
              <th className="p-4">菜品图片</th>
              <th className="p-4">菜品名称</th>
              <th className="p-4">所属分类</th>
              <th className="p-4">售价</th>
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
            ) : dishes.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center p-8 text-gray-400">
                  暂无菜品数据
                </td>
              </tr>
            ) : (
              dishes.map((dish) => (
                <tr key={dish.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                  <td className="p-4 text-center">
                    <input
                      type="checkbox"
                      className="w-4 h-4 rounded text-orange-500 focus:ring-orange-400 cursor-pointer"
                      checked={selectedIds.includes(dish.id)}
                      onChange={() => handleSelectOne(dish.id)}
                    />
                  </td>
                  <td className="p-4">
                    <img
                      src={dish.image || 'https://via.placeholder.com/50'}
                      alt={dish.name}
                      className="w-12 h-12 rounded-lg object-cover bg-gray-100"
                    />
                  </td>
                  <td className="p-4 font-medium text-gray-800">{dish.name}</td>
                  <td className="p-4 text-gray-600">{dish.categoryName || '未分类'}</td>
                  <td className="p-4 font-semibold text-gray-900">¥{dish.price?.toFixed(2)}</td>
                  <td className="p-4">
                    <span
                      className={`px-2.5 py-1 text-xs rounded-full font-medium ${
                        dish.status === 1
                          ? 'bg-green-50 text-green-600 border border-green-200'
                          : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {dish.status === 1 ? '起售' : '停售'}
                    </span>
                  </td>
                  <td className="p-4 text-sm text-gray-400">{dish.updateTime}</td>
                  <td className="p-4 flex items-center gap-2">
                    {/* 修改按钮 */}
                    <button
                      onClick={() => handleOpenEditModal(dish.id)}
                      className="text-xs px-3 py-1.5 rounded-lg font-medium bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors"
                    >
                      修改
                    </button>
                    {/* 状态切换按钮 */}
                    <button
                      onClick={() => handleStatusChange(dish.id, dish.status)}
                      className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors ${
                        dish.status === 1
                          ? 'bg-red-50 text-red-600 hover:bg-red-100'
                          : 'bg-green-50 text-green-600 hover:bg-green-100'
                      }`}
                    >
                      {dish.status === 1 ? '停售' : '起售'}
                    </button>
                    {/* 删除按钮 */}
                    <button
                      onClick={() => handleDelete([dish.id])}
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
          <span>共 {total} 条记录</span>
          <div className="flex gap-2 items-center">
            <button
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
              className="px-3 py-1 border rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              上一页
            </button>
            <span className="px-3 py-1 font-medium text-gray-700">第 {page} 页</span>
            <button
              disabled={page * pageSize >= total}
              onClick={() => setPage(page + 1)}
              className="px-3 py-1 border rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              下一页
            </button>
          </div>
        </div>
      </div>

      {/* 新增 / 修改 菜品模态框 */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl relative animate-in fade-in zoom-in-95 duration-150">
            <h2 className="text-xl font-bold text-gray-800 mb-4">
              {editingId ? '修改菜品' : '新增菜品'}
            </h2>

            <form onSubmit={handleSubmitDish} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">菜品名称</label>
                <input
                  type="text"
                  required
                  placeholder="请输入菜品名称"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">所属分类</label>
                <select
                  required
                  value={formData.categoryId}
                  onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white"
                >
                  <option value="">请选择分类</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">售价 (元)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="0.00"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">菜品图片</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-orange-50 file:text-orange-600 hover:file:bg-orange-100 cursor-pointer"
                />
                {formData.image && (
                  <img
                    src={formData.image}
                    alt="预览"
                    className="mt-2 w-20 h-20 object-cover rounded-lg border border-gray-200"
                  />
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">菜品描述</label>
                <textarea
                  rows={2}
                  placeholder="请输入菜品描述（选填）"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-gray-100 text-gray-600 rounded-lg text-sm font-medium hover:bg-gray-200"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-medium hover:bg-orange-600 disabled:opacity-50"
                >
                  {submitting ? '提交中...' : editingId ? '确认修改' : '确认新增'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}