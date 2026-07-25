/**
 * @file AdminCategoriesPage.jsx
 * @description Admin Category Management Page supporting full CRUD, parent-child hierarchy, Cloudinary images, search & hide/restore status toggling.
 */

import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchCategories,
  createCategory,
  updateCategory,
  toggleCategoryStatus,
  deleteCategory,
} from "../../redux/slices/categorySlice";
import { toast } from "react-hot-toast";
import {
  FiFolder,
  FiPlus,
  FiEdit,
  FiTrash2,
  FiEye,
  FiEyeOff,
  FiSearch,
  FiUploadCloud,
  FiX,
  FiCheck,
  FiCornerDownRight,
  FiImage
} from "react-icons/fi";

const AdminCategoriesPage = () => {
  const dispatch = useDispatch();
  const { categories, loading } = useSelector((state) => state.categories);

  const [searchTerm, setSearchTerm] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);

  // Form State
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [parent, setParent] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");

  // Confirmation Modals
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  useEffect(() => {
    dispatch(fetchCategories());
  }, [dispatch]);

  const handleOpenModal = (cat = null) => {
    if (cat) {
      setEditingCategory(cat);
      setName(cat.name);
      setDescription(cat.description || "");
      setParent(cat.parent?._id || cat.parent || "");
      setSortOrder(cat.sortOrder || 0);
      setImagePreview(cat.image?.url || "");
      setImageFile(null);
    } else {
      setEditingCategory(null);
      setName("");
      setDescription("");
      setParent("");
      setSortOrder(0);
      setImagePreview("");
      setImageFile(null);
    }
    setModalOpen(true);
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Category name is required.");
      return;
    }

    const formData = new FormData();
    formData.append("name", name.trim());
    formData.append("description", description.trim());
    if (parent) formData.append("parent", parent);
    formData.append("sortOrder", sortOrder);
    if (imageFile) formData.append("image", imageFile);

    if (editingCategory) {
      const res = await dispatch(updateCategory({ id: editingCategory._id, formData }));
      if (updateCategory.fulfilled.match(res)) {
        toast.success("Category updated successfully!");
        setModalOpen(false);
      } else {
        toast.error(res.payload || "Failed to update category.");
      }
    } else {
      const res = await dispatch(createCategory(formData));
      if (createCategory.fulfilled.match(res)) {
        toast.success("Category created successfully!");
        setModalOpen(false);
      } else {
        toast.error(res.payload || "Failed to create category.");
      }
    }
  };

  const handleToggleStatus = async (cat) => {
    const res = await dispatch(toggleCategoryStatus(cat._id));
    if (toggleCategoryStatus.fulfilled.match(res)) {
      const statusText = res.payload.isActive ? "restored" : "hidden";
      toast.success(`Category ${statusText} successfully!`);
    } else {
      toast.error(res.payload || "Failed to toggle category status.");
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirmId) return;
    const res = await dispatch(deleteCategory(deleteConfirmId));
    if (deleteCategory.fulfilled.match(res)) {
      toast.success("Category deleted successfully!");
      setDeleteConfirmId(null);
    } else {
      toast.error(res.payload || "Failed to delete category.");
      setDeleteConfirmId(null);
    }
  };

  // Filter Categories by search
  const filteredCategories = categories.filter((cat) =>
    cat.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 fade-in">
      
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-indigo-600 text-xs font-bold uppercase tracking-wider mb-1">
            <FiFolder /> Category Management (Admin Only)
          </div>
          <h1 className="font-heading font-extrabold text-2xl text-slate-900">
            Product Categories
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Create, edit, hide/restore, and organize product categories & sub-categories
          </p>
        </div>

        <button
          onClick={() => handleOpenModal()}
          className="flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-200 transition-all cursor-pointer"
        >
          <FiPlus className="text-lg" /> Add New Category
        </button>
      </div>

      {/* Search & Actions Bar */}
      <div className="flex items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
        <div className="relative flex-1 max-w-md">
          <input
            type="text"
            placeholder="Search categories..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-500"
          />
          <FiSearch className="absolute left-3.5 top-3 text-slate-400" />
        </div>
        <div className="text-xs text-slate-500 font-semibold">
          Total Categories: <span className="text-indigo-600 font-extrabold">{categories.length}</span>
        </div>
      </div>

      {/* Categories List Table */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <div className="spinner mx-auto mb-3"></div>
            <p className="text-slate-500 font-medium text-sm">Loading categories...</p>
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="p-12 text-center">
            <FiFolder className="text-4xl text-slate-300 mx-auto mb-3" />
            <h3 className="font-heading font-bold text-slate-800 text-lg">No Categories Found</h3>
            <p className="text-slate-500 text-xs mt-1">Get started by creating your first category.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-3.5 px-6">Category</th>
                  <th className="py-3.5 px-4">Slug</th>
                  <th className="py-3.5 px-4">Parent Category</th>
                  <th className="py-3.5 px-4 text-center">Products</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredCategories.map((cat) => (
                  <tr key={cat._id} className="hover:bg-slate-50/80 transition-colors">
                    
                    {/* Name & Thumbnail */}
                    <td className="py-3.5 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex-shrink-0 flex items-center justify-center">
                          {cat.image?.url ? (
                            <img src={cat.image.url} alt={cat.name} className="w-full h-full object-cover" />
                          ) : (
                            <FiImage className="text-slate-400 text-lg" />
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            {cat.parent && <FiCornerDownRight className="text-indigo-400 text-xs" />}
                            <span className="font-heading font-bold text-slate-900 text-sm">
                              {cat.name}
                            </span>
                          </div>
                          {cat.description && (
                            <p className="text-xs text-slate-400 truncate max-w-xs">{cat.description}</p>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Slug */}
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-500">
                      {cat.slug}
                    </td>

                    {/* Parent */}
                    <td className="py-3.5 px-4">
                      {cat.parent ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-100">
                          {cat.parent.name || "Sub-Category"}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400 font-medium">— Root Category</span>
                      )}
                    </td>

                    {/* Product Count */}
                    <td className="py-3.5 px-4 text-center font-bold text-slate-700 text-xs">
                      {cat.productCount || 0}
                    </td>

                    {/* Status Badge */}
                    <td className="py-3.5 px-4 text-center">
                      {cat.isActive ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-100">
                          <FiCheck className="text-xs" /> Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-100">
                          <FiEyeOff className="text-xs" /> Hidden
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-6 text-right space-x-1">
                      {/* Hide/Restore Toggle */}
                      <button
                        onClick={() => handleToggleStatus(cat)}
                        className={`p-2 rounded-lg text-xs font-semibold transition-colors ${
                          cat.isActive
                            ? "text-slate-500 hover:text-amber-600 hover:bg-amber-50"
                            : "text-emerald-600 hover:bg-emerald-50"
                        }`}
                        title={cat.isActive ? "Hide Category" : "Restore Category"}
                      >
                        {cat.isActive ? <FiEyeOff className="text-base" /> : <FiEye className="text-base" />}
                      </button>

                      {/* Edit */}
                      <button
                        onClick={() => handleOpenModal(cat)}
                        className="p-2 rounded-lg text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                        title="Edit Category"
                      >
                        <FiEdit className="text-base" />
                      </button>

                      {/* Delete */}
                      <button
                        onClick={() => setDeleteConfirmId(cat._id)}
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        title="Delete Category"
                      >
                        <FiTrash2 className="text-base" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Category Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 space-y-5 border border-slate-100 max-h-[90vh] overflow-y-auto">
            
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="font-heading font-extrabold text-xl text-slate-900">
                {editingCategory ? "Edit Category" : "Create New Category"}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-xl"
              >
                <FiX className="text-xl" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              
              {/* Image Upload */}
              <div>
                <label className="form-label">Category Image (Cloudinary)</label>
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden flex-shrink-0 flex items-center justify-center">
                    {imagePreview ? (
                      <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <FiImage className="text-slate-400 text-xl" />
                    )}
                  </div>
                  <label className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 border-2 border-dashed border-slate-200 rounded-2xl hover:border-indigo-500 hover:bg-indigo-50/30 text-xs font-semibold text-slate-600 cursor-pointer transition-all">
                    <FiUploadCloud className="text-indigo-600 text-lg" />
                    <span>Choose Image File</span>
                    <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                  </label>
                </div>
              </div>

              {/* Name */}
              <div>
                <label className="form-label" htmlFor="catName">Category Name *</label>
                <input
                  id="catName"
                  type="text"
                  placeholder="e.g. Electronics"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="form-input"
                  required
                />
              </div>

              {/* Parent Category */}
              <div>
                <label className="form-label" htmlFor="catParent">Parent Category (Optional)</label>
                <select
                  id="catParent"
                  value={parent}
                  onChange={(e) => setParent(e.target.value)}
                  className="form-input"
                >
                  <option value="">-- None (Top Level Root Category) --</option>
                  {categories
                    .filter((c) => !editingCategory || c._id !== editingCategory._id)
                    .map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </div>

              {/* Description */}
              <div>
                <label className="form-label" htmlFor="catDesc">Description</label>
                <textarea
                  id="catDesc"
                  rows="3"
                  placeholder="Brief category overview..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="form-input"
                ></textarea>
              </div>

              {/* Sort Order */}
              <div>
                <label className="form-label" htmlFor="catSort">Sort Order (Lower appears first)</label>
                <input
                  id="catSort"
                  type="number"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(parseInt(e.target.value, 10) || 0)}
                  className="form-input"
                  min="0"
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-lg shadow-indigo-200 transition-all cursor-pointer disabled:opacity-50"
                >
                  {loading ? "Saving..." : editingCategory ? "Update Category" : "Create Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-6 text-center space-y-4 border border-slate-100">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center text-2xl mx-auto">
              <FiTrash2 />
            </div>
            <h3 className="font-heading font-extrabold text-lg text-slate-900">Delete Category?</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Are you sure you want to delete this category? This action cannot be undone.
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl shadow-lg shadow-rose-200 transition-all"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCategoriesPage;
