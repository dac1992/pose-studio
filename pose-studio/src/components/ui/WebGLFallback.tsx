type WebGLFallbackProps = {
  onRetry: () => void
}

export function WebGLFallback({ onRetry }: WebGLFallbackProps) {
  return (
    <div className="absolute inset-0 flex items-center justify-center overflow-y-auto p-6">
      <div className="max-w-md rounded-lg border border-rose-400/20 bg-[#141419] p-5 shadow-2xl">
        <h2 className="text-base font-semibold text-rose-300">
          3D 视图无法启动
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-zinc-400">
          浏览器没有创建出 WebGL 上下文，所以 3D 画布无法运行。这不是应用
          代码错误，其他面板仍然可用。
        </p>

        <ol className="mt-3 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-zinc-300">
          <li>
            Chrome/Edge：设置 → 系统 → 开启「使用硬件加速（如可用）」，
            然后完全退出并重启浏览器。
          </li>
          <li>
            地址栏打开 <code className="rounded bg-white/10 px-1">chrome://gpu</code>
            ，确认 WebGL 不是 Disabled；若是 Disabled，更新显卡驱动。
          </li>
          <li>
            如果你在远程桌面、虚拟机或沙箱浏览器里，WebGL 可能被禁用；
            请在本机浏览器中打开 <code className="rounded bg-white/10 px-1">http://localhost:5173</code>。
          </li>
          <li>
            仍不行：用 <code className="rounded bg-white/10 px-1">--enable-unsafe-swiftshader</code>
            启动 Chrome 走软件渲染（较慢，仅用于验证）。
          </li>
        </ol>

        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={onRetry}
            className="rounded-md bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-cyan-400"
          >
            重新检测
          </button>
          <span className="text-[10px] text-zinc-600">
            控制台里的 /api/ext/* 404 来自浏览器扩展，与应用无关。
          </span>
        </div>
      </div>
    </div>
  )
}
