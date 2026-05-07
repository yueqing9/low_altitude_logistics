import { useState } from "react";
import { trpc } from "@/lib/trpc";

interface TaskFormDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function TaskFormDialog({ isOpen, onClose, onSuccess }: TaskFormDialogProps) {
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    startLat: "31.32",
    startLng: "120.62",
    startAlt: "10",
    endLat: "31.35",
    endLng: "120.65",
    endAlt: "10",
    cargoWeight: "2.5",
    priority: "5",
  });

  const createTaskMutation = trpc.logistics.createTask.useMutation();

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      await createTaskMutation.mutateAsync({
        name: formData.name,
        description: formData.description,
        startPoint: {
          type: "Point",
          coordinates: [parseFloat(formData.startLng), parseFloat(formData.startLat), parseFloat(formData.startAlt)],
        },
        endPoint: {
          type: "Point",
          coordinates: [parseFloat(formData.endLng), parseFloat(formData.endLat), parseFloat(formData.endAlt)],
        },
        cargoWeight: parseFloat(formData.cargoWeight),
        priority: parseInt(formData.priority),
      });

      // 重置表单
      setFormData({
        name: "",
        description: "",
        startLat: "31.32",
        startLng: "120.62",
        startAlt: "10",
        endLat: "31.35",
        endLng: "120.65",
        endAlt: "10",
        cargoWeight: "2.5",
        priority: "5",
      });

      onSuccess?.();
      onClose();
    } catch (error) {
      console.error("创建任务失败:", error);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="glass-panel w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-border">
          <h2 className="text-lg font-bold text-primary">新建物流任务</h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* 基本信息 */}
          <div>
            <label className="block text-sm font-semibold text-foreground mb-2">
              任务名称 *
            </label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              required
              className="w-full px-3 py-2 rounded border border-border bg-background text-foreground"
              placeholder="例：工业园区快递配送"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-foreground mb-2">
              任务描述
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              className="w-full px-3 py-2 rounded border border-border bg-background text-foreground"
              placeholder="任务详情"
              rows={3}
            />
          </div>

          {/* 起点信息 */}
          <div className="border-t border-border pt-4">
            <h3 className="text-sm font-semibold text-primary mb-3">起点坐标</h3>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  纬度
                </label>
                <input
                  type="number"
                  name="startLat"
                  value={formData.startLat}
                  onChange={handleInputChange}
                  step="0.001"
                  className="w-full px-2 py-1 rounded border border-border bg-background text-foreground text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  经度
                </label>
                <input
                  type="number"
                  name="startLng"
                  value={formData.startLng}
                  onChange={handleInputChange}
                  step="0.001"
                  className="w-full px-2 py-1 rounded border border-border bg-background text-foreground text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  高度(m)
                </label>
                <input
                  type="number"
                  name="startAlt"
                  value={formData.startAlt}
                  onChange={handleInputChange}
                  step="1"
                  className="w-full px-2 py-1 rounded border border-border bg-background text-foreground text-sm"
                />
              </div>
            </div>
          </div>

          {/* 终点信息 */}
          <div className="border-t border-border pt-4">
            <h3 className="text-sm font-semibold text-primary mb-3">终点坐标</h3>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  纬度
                </label>
                <input
                  type="number"
                  name="endLat"
                  value={formData.endLat}
                  onChange={handleInputChange}
                  step="0.001"
                  className="w-full px-2 py-1 rounded border border-border bg-background text-foreground text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  经度
                </label>
                <input
                  type="number"
                  name="endLng"
                  value={formData.endLng}
                  onChange={handleInputChange}
                  step="0.001"
                  className="w-full px-2 py-1 rounded border border-border bg-background text-foreground text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  高度(m)
                </label>
                <input
                  type="number"
                  name="endAlt"
                  value={formData.endAlt}
                  onChange={handleInputChange}
                  step="1"
                  className="w-full px-2 py-1 rounded border border-border bg-background text-foreground text-sm"
                />
              </div>
            </div>
          </div>

          {/* 货物与优先级 */}
          <div className="border-t border-border pt-4 grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">
                货物重量(kg)
              </label>
              <input
                type="number"
                name="cargoWeight"
                value={formData.cargoWeight}
                onChange={handleInputChange}
                step="0.1"
                className="w-full px-3 py-2 rounded border border-border bg-background text-foreground"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">
                优先级
              </label>
              <select
                name="priority"
                value={formData.priority}
                onChange={handleInputChange}
                className="w-full px-3 py-2 rounded border border-border bg-background text-foreground"
              >
                <option value="1">P1 - 最高</option>
                <option value="3">P3 - 高</option>
                <option value="5">P5 - 中</option>
                <option value="7">P7 - 低</option>
                <option value="9">P9 - 最低</option>
              </select>
            </div>
          </div>

          {/* 按钮 */}
          <div className="border-t border-border pt-4 flex gap-3 justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded border border-border text-foreground hover:bg-border/20"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={createTaskMutation.isPending || !formData.name}
              className="px-4 py-2 rounded bg-primary text-primary-foreground font-semibold disabled:opacity-50"
            >
              {createTaskMutation.isPending ? "创建中..." : "创建任务"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
