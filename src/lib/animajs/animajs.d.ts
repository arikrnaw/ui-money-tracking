declare module '@/lib/animajs/loader.js' {
  export function loadAnimalSculpt(base: string, key: string): Promise<Map<string, any>>
}

declare module '@/lib/animajs/detail.js' {
  export function addCloseDetail(
    model: any,
    options?: { density?: number; coat?: boolean },
  ): any
}

declare module '@/lib/animajs/carnivores.js' {
  export type CarnivoreActivity = 'walk' | 'stalk' | 'trot' | 'run' | 'jump' | 'sit' | 'groom' | 'sleep' | 'idle'
  export function makeCarnivore(options: {
    model: any
    ground?: any
    path?: (seconds: number, out: { set: (x: number, y: number) => any }) => any
    activity?: CarnivoreActivity
    phase?: number
  }): (frame: {
    seconds: number
    gait?: CarnivoreActivity
    heading?: number
    strideWeight?: number
    jumpPhase?: number
    jumpSeconds?: number
  }) => any
}

declare module '@/lib/animajs/group.js' {
  export function makeInsectGroup(parent: any, model: any, capacity: number, batchFar?: boolean): {
    reset: (view?: any) => void
    place: (pose: any) => any
    finish: () => any
    dispose: () => void
  }
}

declare module '@/lib/animajs/frame.js' {
  export function makeSurface(options?: any): any
  export function makeInsectView(options?: {
    maxDistance?: number
    nearSpans?: number
    closeSpans?: number
  }): {
    update: (camera: any) => void
  }
}

declare module '@/lib/animajs/catalog.js' {
  export function disposeInsectLibrary(library: Map<string, any>): void
}
