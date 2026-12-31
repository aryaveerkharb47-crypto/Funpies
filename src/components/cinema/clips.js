/**
 * Real cooking footage from Pexels (free for commercial use, no credit required).
 * hd plays on large screens, sd on phones. poster is a still from the same clip, shown until it plays.
 */
const film = (id, hd, sd, poster, by, focus = 'center') => ({
  id, by, focus, hd: `https://videos.pexels.com/video-files/${id}/${hd}.mp4`, sd: `https://videos.pexels.com/video-files/${id}/${sd}.mp4`,
  poster: (w) => `https://images.pexels.com/videos/${id}/${poster}?auto=compress&cs=tinysrgb&w=${w}`,
});
export const CLIPS = {
  flame: film(2882090, '2882090-hd_1280_720_24fps', '2882090-sd_640_360_24fps', 'free-video-2882090.jpg', 'Kelly', '55% center'),
  toss: film(4926171, '4926171-hd_1366_720_30fps', '4926171-sd_640_338_30fps', 'pexels-photo-4926171.jpeg', 'ROMAN'),
  chefFlame: film(37543009, '15907776_540_960_60fps', '15907776_540_960_60fps', 'pexels-photo-37543009.jpeg', 'Talha'),
  chop: film(39587969, '16873813_960_540_30fps', '16873812_640_360_30fps', 'pexels-photo-39587969.jpeg', 'Sergei'),
  wok: film(34804760, '14757064_720_1280_30fps', '14757063_540_960_30fps', 'food-making-industrial-kitchen-professional-dining-professional-kitchen-34804760.jpeg', 'mehmetography', 'center 62%'),
  plate: film(19905875, '19905875-hd_1280_720_24fps', '19905875-sd_640_360_24fps', 'pexels-photo-19905875.jpeg', 'Kelly'),
  serve: film(39453014, '16802864_1280_720_50fps', '16802852_640_360_50fps', 'behind-the-camera-kitchen-meal-39453014.jpeg', 'Oğuzhan'),
  strawberry: film(8212407, '8212407-hd_1280_720_25fps', '8212407-sd_640_360_25fps', 'pexels-photo-8212407.jpeg', 'ArtHouse', '76% center'),
  avocado: film(8212560, '8212560-hd_1280_720_25fps', '8212560-sd_640_360_25fps', 'pexels-photo-8212560.jpeg', 'ArtHouse'),
  salt: film(3195369, '3195369-hd_1280_720_25fps', '3195369-sd_640_360_25fps', 'free-video-3195369.jpg', 'Pressmaster', '70% center'),
  fork: film(6222584, '6222584-hd_1280_720_24fps', '6222584-sd_640_360_24fps', 'pexels-photo-6222584.jpeg', 'Antonius'),
  steam: film(9694805, '9694805-sd_640_338_25fps', '9694805-sd_640_338_25fps', 'pexels-photo-9694805.jpeg', 'cottonbro'),
};
