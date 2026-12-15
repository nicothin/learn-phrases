import { ArrowD } from './icons/ArrowD';
import { ArrowL } from './icons/ArrowL';
import { ArrowR } from './icons/ArrowR';
import { ArrowT } from './icons/ArrowT';
import { Burger } from './icons/Burger';
import { Close } from './icons/Close';
import { Done } from './icons/Done';
import { Download } from './icons/Download';
import { Error } from './icons/Error';
import { Export } from './icons/Export';
import { Import } from './icons/Import';
import { Moon } from './icons/Moon';
import { Plus } from './icons/Plus';
import { Refresh } from './icons/Refresh';
import { Sound } from './icons/Sound';
import { Success } from './icons/Success';
import { Sun } from './icons/Sun';
import { Trash } from './icons/Trash';
import { Upload } from './icons/Upload';

export const ICONS = {
  done: Done,
  success: Success,
  error: Error,
  'arrow-l': ArrowL,
  'arrow-r': ArrowR,
  'arrow-d': ArrowD,
  'arrow-t': ArrowT,
  upload: Upload,
  download: Download,
  plus: Plus,
  trash: Trash,
  sound: Sound,
  burger: Burger,
  close: Close,
  refresh: Refresh,
  export: Export,
  import: Import,
  sun: Sun,
  moon: Moon,
} as const;
