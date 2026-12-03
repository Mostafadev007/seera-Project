import {Config} from '@remotion/cli/config';

Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(92);
Config.setOverwriteOutput(true);
Config.setCodec('h264');
Config.setCrf(17);
Config.setAudioBitrate('320k');
Config.setConcurrency(4);
Config.setPixelFormat('yuv420p');
Config.setChromiumOpenGlRenderer('angle');
