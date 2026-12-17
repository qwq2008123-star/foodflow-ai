export const modes=[['常规包装',75,0],['增派两名包装员',85,360],['启用备用封装机',96,850]]
export function capacity(mode,fault){return modes[mode][1]-(fault?[25,25,10][mode]:0)}
