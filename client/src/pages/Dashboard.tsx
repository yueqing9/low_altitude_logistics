import { useEffect, useState } from "react";
import { LogisticsMap3D } from "@/components/LogisticsMap3D";
import { TaskFormDialog } from "@/components/TaskFormDialog";
import DroneFlightSimulation from "@/components/DroneFlightSimulation";
import { trpc } from "@/lib/trpc";
import type { Point3D } from "../../../server/pathPlanning";
import type { Map as MapLibreMap } from 'maplibre-gl';

interface Task {
  id: number;
  taskId: string;
  name: string;
  status: "PENDING" | "IN_PROGRESS" | "COMPLETED" | "FAILED";
  startCoords: Point3D | null;
  endCoords: Point3D | null;
  plannedWaypoints: Point3D[];
  priority: number;
  cargoWeight?: string | null;
}

interface LogisticsMap3DProps {
  selectedTask: any;
  onMapReady?: (map: MapLibreMap) => void;
}

export default function Dashboard() {
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [stats, setStats] = useState({
    activeTasks: 0,
    completedTasks: 0,
    totalTasks: 0,
    uavSites: 0,
    noFlyZones: 0,
  });
  const [isPlanning, setIsPlanning] = useState(false);
  const [planningError, setPlanningError] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [mapInstance, setMapInstance] = useState<MapLibreMap | null>(null);
  const [routePoints, setRoutePoints] = useState<Array<{ lng: number; lat: number; altitude: number }>>([]);

  // 获取任务列表
  const tasksQuery = trpc.logistics.getTasks.useQuery();
  const statsQuery = trpc.logistics.getStats.useQuery();
  const planRouteMutation = trpc.logistics.planRoute.useMutation();

  useEffect(() => {
    if (tasksQuery.data) {
      setTasks(tasksQuery.data as Task[]);
    }
  }, [tasksQuery.data]);

  useEffect(() => {
    if (statsQuery.data) {
      setStats(statsQuery.data);
    }
  }, [statsQuery.data]);

  const selectedTask = selectedTaskId
    ? tasks.find((t) => t.id === selectedTaskId)
    : null;

  const handlePlanRoute = async () => {
    if (!selectedTask || !selectedTask.startCoords || !selectedTask.endCoords) {
      setPlanningError("缺少起点或终点坐标");
      return;
    }

    setIsPlanning(true);
    setPlanningError(null);

    try {
      const result = await planRouteMutation.mutateAsync({
        startPoint: {
          type: "Point",
          coordinates: [
            selectedTask.startCoords.lng,
            selectedTask.startCoords.lat,
            selectedTask.startCoords.alt,
          ],
        },
        endPoint: {
          type: "Point",
          coordinates: [
            selectedTask.endCoords.lng,
            selectedTask.endCoords.lat,
            selectedTask.endCoords.alt,
          ],
        },
        startAltitude: selectedTask.startCoords.alt,
        endAltitude: selectedTask.endCoords.alt,
        cargoWeight: selectedTask.cargoWeight
          ? parseFloat(selectedTask.cargoWeight)
          : undefined,
        priority: selectedTask.priority,
      });

      if (result.success && result.waypoints) {
        console.log("路径规划成功", result);
        // 将规划的路径点转换为飞行动画所需的格式
        const points = result.waypoints.map((p: any) => ({
          lng: p.lng || p[0],
          lat: p.lat || p[1],
          altitude: p.alt || p[2] || 50,
        }));
        setRoutePoints(points);
      } else {
        setPlanningError(result.error || "路径规划失败");
      }
    } catch (error) {
      setPlanningError("路径规划异常");
      console.error(error);
    } finally {
      setIsPlanning(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "PENDING":
        return "status-warning";
      case "IN_PROGRESS":
        return "status-active";
      case "COMPLETED":
        return "status-active";
      case "FAILED":
        return "status-error";
      default:
        return "status-inactive";
    }
  };

  const getStatusText = (status: string) => {
    const statusMap: Record<string, string> = {
      PENDING: "待处理",
      IN_PROGRESS: "进行中",
      COMPLETED: "已完成",
      FAILED: "失败",
    };
    return statusMap[status] || status;
  };

  return (
    <div className="logistics-layout">
      {/* 左侧：任务列表面板 */}
      <div className="logistics-panel glass-panel">
        <div className="p-4 border-b border-border">
          <h2 className="text-lg font-bold text-primary">物流任务</h2>
          <p className="text-xs text-muted-foreground mt-1">
            总任务: {stats.totalTasks}
          </p>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-2 space-y-2">
          {tasks.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>暂无任务</p>
            </div>
          ) : (
            tasks.map((task) => (
              <div
                key={task.id}
                onClick={() => setSelectedTaskId(task.id)}
                className={`p-3 rounded cursor-pointer transition-all ${
                  selectedTaskId === task.id
                    ? "glass-panel glow-border"
                    : "glass-panel hover:border-primary/50"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-sm text-primary truncate">
                      {task.name}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-1 truncate">
                      {task.taskId}
                    </p>
                  </div>
                  <div className={`status-indicator ${getStatusColor(task.status)}`} />
                </div>

                <div className="mt-2 flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">
                    {getStatusText(task.status)}
                  </span>
                  <span className="text-accent">P{task.priority}</span>
                </div>

                {task.cargoWeight && (
                  <div className="mt-1 text-xs text-muted-foreground">
                    重量: {task.cargoWeight}kg
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        <div className="p-4 border-t border-border">
          <button
            onClick={() => setIsFormOpen(true)}
            className="w-full py-2 px-3 text-sm font-semibold"
          >
            新建任务
          </button>
        </div>

        <TaskFormDialog
          isOpen={isFormOpen}
          onClose={() => setIsFormOpen(false)}
          onSuccess={() => {
            tasksQuery.refetch();
            statsQuery.refetch();
          }}
        />
      </div>

      {/* 中央：3D 地图 */}
      <div className="glass-panel overflow-hidden">
        <LogisticsMap3D
          selectedTask={
            selectedTask
              ? {
                  startCoords: selectedTask.startCoords || {
                    lng: 120.62,
                    lat: 31.32,
                    alt: 0,
                  },
                  endCoords: selectedTask.endCoords || {
                    lng: 120.62,
                    lat: 31.32,
                    alt: 0,
                  },
                  waypoints: selectedTask.plannedWaypoints,
                }
              : null
          }
          onMapReady={setMapInstance as any}
        />
        {/* 无人机飞行动画模拟 */}
        {routePoints.length > 0 && (
          <DroneFlightSimulation
            map={mapInstance}
            routePoints={routePoints}
            onSimulationStart={() => console.log('飞行开始')}
            onSimulationEnd={() => console.log('飞行完成')}
          />
        )}
      </div>

      {/* 右侧：数据报表面板 */}
      <div className="logistics-panel glass-panel">
        <div className="p-4 border-b border-border">
          <h2 className="text-lg font-bold text-primary">调度数据</h2>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {/* 统计卡片 */}
          <div className="space-y-3">
            <div className="p-3 rounded border border-border/50 hover:border-primary/50 transition-colors">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">活跃任务</span>
                <span className="text-2xl font-bold text-primary">
                  {stats.activeTasks}
                </span>
              </div>
              <div className="mt-2 h-1 bg-border/30 rounded overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-primary to-secondary"
                  style={{
                    width: `${(stats.activeTasks / Math.max(stats.totalTasks, 1)) * 100}%`,
                  }}
                />
              </div>
            </div>

            <div className="p-3 rounded border border-border/50 hover:border-primary/50 transition-colors">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">已完成</span>
                <span className="text-2xl font-bold text-primary">
                  {stats.completedTasks}
                </span>
              </div>
              <div className="mt-2 h-1 bg-border/30 rounded overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-primary to-secondary"
                  style={{
                    width: `${(stats.completedTasks / Math.max(stats.totalTasks, 1)) * 100}%`,
                  }}
                />
              </div>
            </div>

            <div className="p-3 rounded border border-border/50 hover:border-primary/50 transition-colors">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">禁飞区</span>
                <span className="text-2xl font-bold text-accent">
                  {stats.noFlyZones}
                </span>
              </div>
            </div>

            <div className="p-3 rounded border border-border/50 hover:border-primary/50 transition-colors">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">起降点</span>
                <span className="text-2xl font-bold text-secondary">
                  {stats.uavSites}
                </span>
              </div>
            </div>
          </div>

          {/* 任务详情 */}
          {selectedTask && (
            <div className="p-3 rounded border border-primary/30 bg-primary/5">
              <h3 className="text-sm font-semibold text-primary mb-2">任务详情</h3>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">任务ID:</span>
                  <span className="text-foreground">{selectedTask.taskId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">状态:</span>
                  <span className={`text-${getStatusColor(selectedTask.status)}`}>
                    {getStatusText(selectedTask.status)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">优先级:</span>
                  <span className="text-accent">P{selectedTask.priority}</span>
                </div>
                {selectedTask.cargoWeight && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">货物:</span>
                    <span className="text-foreground">
                      {selectedTask.cargoWeight}kg
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 错误提示 */}
          {planningError && (
            <div className="p-3 rounded border border-destructive/50 bg-destructive/10">
              <p className="text-xs text-destructive">{planningError}</p>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-border space-y-2">
          <button
            onClick={handlePlanRoute}
            disabled={isPlanning || !selectedTask}
            className="w-full py-2 px-3 text-sm font-semibold disabled:opacity-50"
          >
            {isPlanning ? "规划中..." : "规划路径"}
          </button>
          <button className="w-full py-2 px-3 text-sm font-semibold bg-secondary/20 text-secondary">
            刷新数据
          </button>
        </div>
      </div>
    </div>
  );
}
