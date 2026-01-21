import { config } from '@vue/test-utils';
import Vant from 'vant';

config.global.plugins = [Vant];
config.global.stubs = {
  'router-view': true,
  'van-tabbar': true,
  'van-tabbar-item': true
};
