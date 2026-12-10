export type Paper = {
  title: string
  authors: string
  year: string
  venue: string
  link: string
  tag: 'video' | 'dataset' | 'survey' | 'mobile'
  note: string
}

export const PAPERS: Paper[] = [
  {
    title: 'FERV39k: A Large-Scale Multi-Scene Dataset for Facial Expression Recognition in Videos',
    authors: 'Yan Wang, Yixuan Sun, Yiwen Huang et al.',
    year: '2022',
    venue: 'CVPR',
    link: 'https://openaccess.thecvf.com/content/CVPR2022/html/Wang_FERV39k_A_Large-Scale_Multi-Scene_Dataset_for_Facial_Expression_Recognition_in_CVPR_2022_paper.html',
    tag: 'video',
    note: '38,935 video clips with 7 basic expressions across 22 scenes. The same smile scores differently in a talk show and a formal event, so context matters.',
  },
  {
    title: 'DFEW: A Large-Scale Database for Recognizing Dynamic Facial Expressions in the Wild',
    authors: 'Xingxun Jiang, Yuan Zong, Wenming Zheng et al.',
    year: '2020',
    venue: 'ACM Multimedia',
    link: 'https://doi.org/10.1145/3394171.3413620',
    tag: 'video',
    note: 'Over 16,000 movie clips with unconstrained faces. It moved video emotion work from lab clips to real footage.',
  },
  {
    title: 'Rethinking the Learning Paradigm for Dynamic Facial Expression Recognition',
    authors: 'Hanyang Wang, Bo Li, Shuang Wu et al.',
    year: '2023',
    venue: 'CVPR',
    link: 'https://openaccess.thecvf.com/content/CVPR2023/papers/Wang_Rethinking_the_Learning_Paradigm_for_Dynamic_Facial_Expression_Recognition_CVPR_2023_paper.pdf',
    tag: 'video',
    note: 'Most frames in a clip are not the peak expression. Treating them as weak labels beats throwing them away.',
  },
  {
    title: 'Robust Dynamic Facial Expression Recognition',
    authors: 'Feng Liu, Hanyang Wang, Siyuan Shen',
    year: '2025',
    venue: 'arXiv',
    link: 'https://arxiv.org/abs/2502.16129',
    tag: 'video',
    note: 'Handles noisy and hard clips together. Useful for the messy video that a pair of glasses records.',
  },
  {
    title: 'Video-Based Frame-Level Facial Analysis of Affective Behavior on Mobile Devices Using EfficientNets',
    authors: 'Andrey V. Savchenko',
    year: '2022',
    venue: 'CVPR Workshops (ABAW)',
    link: 'https://openaccess.thecvf.com/content/CVPR2022W/ABAW/papers/Savchenko_Video-Based_Frame-Level_Facial_Analysis_of_Affective_Behavior_on_Mobile_Devices_CVPRW_2022_paper.pdf',
    tag: 'mobile',
    note: 'One EfficientNet trained on AffectNet, with median smoothing over frames. Real-time emotion analysis on a phone is feasible.',
  },
  {
    title: 'Advances in Facial Expression Recognition: A Survey of Methods, Benchmarks, Models, and Datasets',
    authors: 'Thomas Kopalidis, Vassilios Solachidis, Nicholas Vretos, Petros Daras',
    year: '2024',
    venue: 'MDPI Information',
    link: 'https://www.mdpi.com/2078-2489/15/3/135',
    tag: 'survey',
    note: 'Deep models still fight overfitting, lighting, head pose and identity bias. Accuracy on a benchmark does not travel to every face.',
  },
  {
    title: 'Evaluating Facial Expression Recognition Datasets for Deep Learning',
    authors: 'F. Xavier Gaya-Morey, Cristina Manresa-Yee, Célia Martinie, Jose M. Buades-Rubio',
    year: '2025',
    venue: 'arXiv',
    link: 'https://arxiv.org/abs/2503.20428',
    tag: 'survey',
    note: 'Big web-collected sets generalise better but carry label noise and demographic bias. A confident label can still be wrong.',
  },
  {
    title: 'AffectNet: A Database for Facial Expression, Valence, and Arousal Computing in the Wild',
    authors: 'Ali Mollahosseini, Behzad Hasani, Mohammad H. Mahoor',
    year: '2017',
    venue: 'IEEE Transactions on Affective Computing',
    link: 'https://doi.org/10.1109/TAFFC.2017.2740923',
    tag: 'dataset',
    note: 'Over one million internet faces with 7 expressions plus valence and arousal. It is the base for many phone-sized emotion models.',
  },
]
