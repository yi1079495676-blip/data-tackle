import React, { useMemo, useState } from 'react';
import {
  Activity,
  Bell,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock3,
  HeartPulse,
  Home,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Volume2,
  Watch,
} from 'lucide-react';
import { cn } from './lib/utils';

interface Lesson {
  id: string;
  title: string;
  plainTitle: string;
  icon: React.ElementType;
  color: string;
  summary: string;
  examples: string[];
  steps: string[];
  parentTip: string;
}

const lessons: Lesson[] = [
  {
    id: 'iphone-basics',
    title: 'iPhone 是随身小管家',
    plainTitle: '先认识 iPhone',
    icon: Smartphone,
    color: 'from-sky-500 to-blue-600',
    summary: '把 iPhone 想成一个会打电话、能拍照、能导航、能提醒吃药和联系家人的小助手。',
    examples: ['打电话、发微信、视频通话', '拍照保存生活瞬间', '地图导航、查看天气、设置闹钟'],
    steps: ['按一下侧边电源键点亮屏幕。', '用手指轻点图标打开功能。', '从屏幕底部向上滑，回到主屏幕。'],
    parentTip: '不用害怕点错，大多数页面都可以点“返回”或从底部上滑回家。',
  },
  {
    id: 'watch-basics',
    title: 'Apple Watch 是戴在手上的提醒器',
    plainTitle: '先认识 Apple Watch',
    icon: Watch,
    color: 'from-violet-500 to-purple-600',
    summary: 'Apple Watch 像一块会提醒、会看健康、也能接电话的小手表，适合不方便拿手机时使用。',
    examples: ['抬手看时间和消息', '走路、心率、运动记录', '来电话时在手腕上轻轻震动提醒'],
    steps: ['抬起手腕，屏幕会亮。', '点一下屏幕选择功能。', '按右侧表冠按钮，可以回到应用列表。'],
    parentTip: '手表不是必须一直操作，它最重要的是提醒您：电话、消息、健康和安全。',
  },
  {
    id: 'communication',
    title: '联系家人：电话、消息和视频',
    plainTitle: '怎么联系家人',
    icon: MessageCircle,
    color: 'from-emerald-500 to-teal-600',
    summary: 'iPhone 负责完整沟通；Apple Watch 负责快速接听、查看和简单回复。',
    examples: ['iPhone：拨号、微信语音、FaceTime 视频', 'Apple Watch：接听来电、看短信、语音回复', '通知声音和震动会提醒您不要错过重要消息'],
    steps: ['看到来电时，点绿色按钮接听。', '不方便说话时，点红色按钮挂断，稍后再回拨。', '收到消息时，可以点开查看，短消息可用语音回复。'],
    parentTip: '建议把子女、老伴、邻居等常用联系人放到“个人收藏”，找起来更快。',
  },
  {
    id: 'health',
    title: '健康功能：心率、运动和用药提醒',
    plainTitle: '健康有什么用',
    icon: HeartPulse,
    color: 'from-rose-500 to-red-600',
    summary: 'Apple Watch 可以记录心率、步数、运动；iPhone 可以集中查看健康数据和设置提醒。',
    examples: ['每天走了多少步', '静息心率大概是多少', '按时吃药、喝水、起身活动提醒'],
    steps: ['在 iPhone 上打开“健康”查看记录。', '在 Apple Watch 上打开“健身记录”看当天活动。', '让家人帮忙设置用药或日程提醒。'],
    parentTip: '这些数据只做日常参考；身体不舒服时，要及时联系医生或家人。',
  },
  {
    id: 'safety',
    title: '安全功能：紧急求助和定位',
    plainTitle: '遇到急事怎么办',
    icon: ShieldCheck,
    color: 'from-amber-500 to-orange-600',
    summary: '遇到摔倒、不舒服或迷路时，iPhone 和 Apple Watch 可以帮助联系紧急联系人。',
    examples: ['紧急 SOS 呼叫', '共享位置给家人', 'Apple Watch 跌倒检测提醒'],
    steps: ['提前请家人设置紧急联系人。', '外出时保持 iPhone 有电、Apple Watch 戴在手上。', '遇到危险，长按设备侧边按钮，按屏幕提示求助。'],
    parentTip: '最好和家人一起练习一次“如何求助”，真正遇事时就不会慌。',
  },
  {
    id: 'daily',
    title: '日常小功能：付款、导航和找手机',
    plainTitle: '日常小帮手',
    icon: MapPin,
    color: 'from-indigo-500 to-fuchsia-600',
    summary: '这些功能能让生活更省心：出门导航、查天气、设闹钟、找不到手机时让手机响。',
    examples: ['地图带路去医院、菜市场或车站', '闹钟提醒做饭、吃药、接孩子', 'Apple Watch 点“找 iPhone”让手机发出声音'],
    steps: ['想去哪里，可以在地图里输入地点。', '需要提醒时，对 Siri 说“提醒我下午三点吃药”。', '手机找不到时，在手表控制中心点手机图标。'],
    parentTip: '先学最常用的 3 个功能就够了：电话、提醒、导航。熟了再学更多。',
  },
];

const quickTips = [
  { icon: Volume2, text: '声音太小：按 iPhone 左侧音量键，或打开“设置 - 声音”。' },
  { icon: Bell, text: '消息太多：让家人帮您只保留电话、短信、微信、健康提醒。' },
  { icon: Clock3, text: '电量焦虑：每天睡前给 iPhone 和 Apple Watch 充电。' },
  { icon: Phone, text: '不会操作：先别急，直接给家人打电话，比自己乱点更安全。' },
];

export default function App() {
  const [activeLessonId, setActiveLessonId] = useState(lessons[0].id);
  const [completed, setCompleted] = useState<string[]>([]);

  const activeLesson = useMemo(
    () => lessons.find((lesson) => lesson.id === activeLessonId) ?? lessons[0],
    [activeLessonId],
  );

  const progress = Math.round((completed.length / lessons.length) * 100);

  const toggleCompleted = (lessonId: string) => {
    setCompleted((current) =>
      current.includes(lessonId)
        ? current.filter((id) => id !== lessonId)
        : [...current, lessonId],
    );
  };

  const ActiveIcon = activeLesson.icon;

  return (
    <main className="min-h-screen bg-[#f6f1e8] text-stone-900">
      <section className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-6 px-4 py-5 sm:px-6 lg:px-8">
        <header className="overflow-hidden rounded-[2rem] bg-stone-950 text-white shadow-2xl shadow-stone-300">
          <div className="grid gap-8 p-6 md:grid-cols-[1.2fr_0.8fr] md:p-10">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm text-amber-100 ring-1 ring-white/15">
                <Sparkles className="h-4 w-4" /> 给父母看的科技入门小程序
              </div>
              <div className="space-y-4">
                <h1 className="text-4xl font-black leading-tight tracking-tight md:text-6xl">
                  轻松认识 iPhone 和 Apple Watch
                </h1>
                <p className="max-w-2xl text-lg leading-8 text-stone-200 md:text-xl">
                  用生活中的比喻讲清楚常用功能：打电话、看消息、健康记录、紧急求助、导航和提醒。
                  每一课都配有“能做什么”“怎么操作”“给父母的小建议”。
                </p>
              </div>
              <div className="flex flex-wrap gap-3 text-sm font-semibold text-stone-900">
                <span className="rounded-full bg-amber-200 px-4 py-2">字大好读</span>
                <span className="rounded-full bg-emerald-200 px-4 py-2">步骤简单</span>
                <span className="rounded-full bg-sky-200 px-4 py-2">适合陪爸妈一起学</span>
              </div>
            </div>

            <div className="rounded-[1.5rem] bg-white/10 p-5 ring-1 ring-white/15 backdrop-blur">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-sm text-stone-300">学习进度</p>
                  <p className="text-3xl font-black">{progress}%</p>
                </div>
                <BookOpen className="h-10 w-10 text-amber-200" />
              </div>
              <div className="h-4 overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-300 to-emerald-300 transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="mt-4 text-sm leading-6 text-stone-300">
                学完一课后点击“我学会了”，下次陪父母复习时可以快速看到还剩哪些内容。
              </p>
            </div>
          </div>
        </header>

        <div className="grid flex-1 gap-6 lg:grid-cols-[360px_1fr]">
          <aside className="rounded-[2rem] bg-white p-4 shadow-xl shadow-stone-200">
            <div className="mb-4 flex items-center gap-3 px-2">
              <Home className="h-5 w-5 text-stone-500" />
              <h2 className="text-xl font-black">学习目录</h2>
            </div>
            <div className="space-y-3">
              {lessons.map((lesson, index) => {
                const LessonIcon = lesson.icon;
                const isActive = lesson.id === activeLessonId;
                const isDone = completed.includes(lesson.id);

                return (
                  <button
                    key={lesson.id}
                    onClick={() => setActiveLessonId(lesson.id)}
                    className={cn(
                      'w-full rounded-2xl p-4 text-left transition-all',
                      isActive
                        ? 'bg-stone-950 text-white shadow-lg shadow-stone-200'
                        : 'bg-stone-50 text-stone-800 hover:bg-stone-100',
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <div className={cn('rounded-xl bg-gradient-to-br p-3 text-white', lesson.color)}>
                        <LessonIcon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold uppercase tracking-wider opacity-60">第 {index + 1} 课</p>
                        <p className="truncate text-lg font-black">{lesson.plainTitle}</p>
                      </div>
                      {isDone ? <CheckCircle2 className="h-5 w-5 text-emerald-400" /> : <ChevronRight className="h-5 w-5 opacity-40" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          <section className="rounded-[2rem] bg-white p-5 shadow-xl shadow-stone-200 md:p-8">
            <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div className="flex gap-4">
                <div className={cn('rounded-3xl bg-gradient-to-br p-5 text-white shadow-lg', activeLesson.color)}>
                  <ActiveIcon className="h-10 w-10" />
                </div>
                <div>
                  <p className="text-sm font-black text-stone-400">当前课程</p>
                  <h2 className="text-3xl font-black leading-tight md:text-4xl">{activeLesson.title}</h2>
                </div>
              </div>
              <button
                onClick={() => toggleCompleted(activeLesson.id)}
                className={cn(
                  'rounded-full px-5 py-3 text-base font-black transition-all',
                  completed.includes(activeLesson.id)
                    ? 'bg-emerald-100 text-emerald-700 ring-2 ring-emerald-200'
                    : 'bg-stone-950 text-white hover:bg-stone-800',
                )}
              >
                {completed.includes(activeLesson.id) ? '已学会，可再复习' : '我学会了'}
              </button>
            </div>

            <div className="grid gap-5 xl:grid-cols-[1fr_0.9fr]">
              <article className="space-y-5">
                <div className="rounded-3xl bg-amber-50 p-6 ring-1 ring-amber-100">
                  <h3 className="mb-3 text-2xl font-black">一句话说明</h3>
                  <p className="text-xl leading-9 text-stone-700">{activeLesson.summary}</p>
                </div>

                <div className="rounded-3xl bg-stone-50 p-6">
                  <h3 className="mb-4 text-2xl font-black">它能帮您做什么？</h3>
                  <ul className="space-y-3">
                    {activeLesson.examples.map((example) => (
                      <li key={example} className="flex gap-3 text-lg leading-8 text-stone-700">
                        <CheckCircle2 className="mt-1 h-6 w-6 shrink-0 text-emerald-500" />
                        <span>{example}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>

              <article className="space-y-5">
                <div className="rounded-3xl bg-sky-50 p-6 ring-1 ring-sky-100">
                  <h3 className="mb-4 text-2xl font-black">照着做</h3>
                  <ol className="space-y-4">
                    {activeLesson.steps.map((step, index) => (
                      <li key={step} className="flex gap-4 text-lg leading-8 text-stone-700">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-600 text-base font-black text-white">
                          {index + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="rounded-3xl bg-emerald-50 p-6 ring-1 ring-emerald-100">
                  <h3 className="mb-3 text-2xl font-black">给父母的小建议</h3>
                  <p className="text-xl leading-9 text-stone-700">{activeLesson.parentTip}</p>
                </div>
              </article>
            </div>
          </section>
        </div>

        <section className="rounded-[2rem] bg-white p-5 shadow-xl shadow-stone-200 md:p-6">
          <div className="mb-4 flex items-center gap-3">
            <Activity className="h-6 w-6 text-rose-500" />
            <h2 className="text-2xl font-black">常见小问题</h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {quickTips.map((tip) => {
              const TipIcon = tip.icon;
              return (
                <div key={tip.text} className="rounded-2xl bg-stone-50 p-5">
                  <TipIcon className="mb-3 h-7 w-7 text-stone-500" />
                  <p className="text-base leading-7 text-stone-700">{tip.text}</p>
                </div>
              );
            })}
          </div>
        </section>
      </section>
    </main>
  );
}
