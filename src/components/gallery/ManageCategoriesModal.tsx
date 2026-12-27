import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Tags, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface ManageCategoriesModalProps {
  onClose: () => void;
}

export const ManageCategoriesModal: React.FC<ManageCategoriesModalProps> = ({ onClose }) => {
  const { categories, addCategory, deleteCategory } = useApp();
  const [newCatInput, setNewCatInput] = useState<string>('');

  const handleAddCat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatInput.trim()) return;
    addCategory(newCatInput.trim());
    setNewCatInput('');
  };

  return (
    <AnimatePresence>
      <div 
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-2xl overflow-y-auto"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <motion.div 
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.94 }}
          className="relative w-full max-w-lg bg-[#0e041a] border border-purple-500/30 rounded-3xl p-5 sm:p-7 shadow-2xl text-white my-auto max-h-[90vh] flex flex-col"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-purple-500/20">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-purple-500/30">
                <Tags className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-extrabold text-base sm:text-lg text-white">Manage Room Categories</h3>
                <p className="text-xs text-purple-200/70">Create or remove room categories</p>
              </div>
            </div>
            <button 
              onClick={onClose}
              className="px-3 py-1.5 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              title="Exit Categories"
              aria-label="Exit Categories"
            >
              <X className="w-4 h-4" />
              <span>Exit</span>
            </button>
          </div>

          {/* Create Category Form */}
          <form onSubmit={handleAddCat} className="mt-4 flex gap-2">
            <input
              type="text"
              placeholder="New Category Name (e.g. VIP Chalet)..."
              value={newCatInput}
              onChange={(e) => setNewCatInput(e.target.value)}
              className="flex-1 px-4 py-2.5 rounded-2xl bg-white/10 border border-white/20 text-xs text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-purple-400"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-purple-900/40 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add
            </button>
          </form>

          {/* List of Categories */}
          <div className="flex-1 overflow-y-auto custom-scrollbar my-4 space-y-2 max-h-60">
            {categories.map((cat) => (
              <div 
                key={cat}
                className="p-3 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between hover:border-purple-500/30 transition"
              >
                <span className="text-xs font-semibold text-white">{cat}</span>
                <button
                  onClick={() => deleteCategory(cat)}
                  className="p-1.5 rounded-xl bg-red-500/20 hover:bg-red-500/40 text-red-300 transition cursor-pointer"
                  title="Delete category"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Bottom Exit Button */}
          <div className="pt-3 border-t border-purple-500/20 flex justify-end">
            <button
              onClick={onClose}
              className="w-full sm:w-auto px-5 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Exit Window</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
