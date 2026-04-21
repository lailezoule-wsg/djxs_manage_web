/**
 * 与后端菜单 icon 字段（Element Plus 图标组件名）对应
 */
import {
  Avatar,
  Collection,
  DocumentChecked,
  FolderOpened,
  Key,
  List,
  Medal,
  Menu,
  Monitor,
  Odometer,
  Picture,
  Promotion,
  Reading,
  Setting,
  Share,
  Tickets,
  Tools,
  User,
  UserFilled,
  VideoCamera
} from '@element-plus/icons-vue'

const MAP = {
  Odometer,
  User,
  Medal,
  FolderOpened,
  VideoCamera,
  Reading,
  Collection,
  List,
  DocumentChecked,
  Tickets,
  Share,
  Setting,
  Promotion,
  Monitor,
  Picture,
  Tools,
  Key,
  Menu,
  UserFilled,
  Avatar
}

export function getMenuIcon(name) {
  if (!name || typeof name !== 'string') return Menu
  const comp = MAP[name.trim()]
  return comp || Menu
}
