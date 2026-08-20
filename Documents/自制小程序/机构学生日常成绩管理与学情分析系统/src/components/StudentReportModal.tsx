import React from 'react';
import { Student, ScoreRecord } from '../types';
import { normalizeExamCategory, getExamCategoryLabel } from '../utils/analysis';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts';
import {
  Printer,
  X,
  Award,
  TrendingUp,
  AlertTriangle,
  GraduationCap,
  Calendar,
  User,
  BookOpen,
  CheckCircle,
  Tag,
  Building2,
  School
} from 'lucide-react';

interface StudentReportModalProps {
  student: Student;
  records: ScoreRecord[];
  onClose: () => void;
}

export const StudentReportModal: React.FC<StudentReportModalProps> = ({
  student,
  records,
  onClose
}) => {
  // Sort records ascending by date
  const sortedRecords = [...records].sort(
    (a, b) => new Date(a.examDate).getTime() - new Date(b.examDate).getTime()
  );

  const scores = sortedRecords.filter(r => r.attendance === 'present').map(r => r.score);
  const avgScore = scores.length > 0
    ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1)
    : '0';
  const maxScore = scores.length > 0 ? Math.max(...scores) : 0;
  const minScore = scores.length > 0 ? Math.min(...scores) : 0;

  const latestRecord = sortedRecords[sortedRecords.length - 1];
  const prevRecord = sortedRecords.length > 1 ? sortedRecords[sortedRecords.length - 2] : null;
  const scoreDelta = (latestRecord && prevRecord) ? latestRecord.score - prevRecord.score : null;

  // Weak points frequency
  const weakPointCounts: { [tag: string]: number } = {};
  sortedRecords.forEach(r => {
    r.weakPoints.forEach(t => {
      weakPointCounts[t] = (weakPointCounts[t] || 0) + 1;
    });
  });
  const topWeakPoints = Object.entries(weakPointCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  // Chart data
  const chartData = sortedRecords.map(r => ({
    name: `${r.unit.split(' ')[0] || r.unit}`,
    score: r.score,
    date: r.examDate,
    title: r.examTitle,
    level: r.level
  }));

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-4xl w-full my-8 shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Top Modal Controls (Hidden in print) */}
        <div className="px-6 py-3 bg-slate-800 text-white flex items-center justify-between print:hidden">
          <div className="flex items-center space-x-2 text-sm font-medium">
            <GraduationCap className="w-5 h-5 text-indigo-400" />
            <span>学生个人学情成长档案与家校互通报告单</span>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center transition"
            >
              <Printer className="w-4 h-4 mr-1.5" />
              打印/导出报告单
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Report Content */}
        <div className="p-8 overflow-y-auto space-y-6 print:p-0 print:overflow-visible text-slate-800">
          {/* Institutional Report Header */}
          <div className="border-b-2 border-indigo-600 pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-indigo-600">
                TRAINING ACADEMY STUDENT ACADEMIC DOSSIER
              </div>
              <h2 className="text-2xl font-black text-slate-900 mt-0.5">
                知行智学 · 学员学情成长诊断与评测报告单
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                分级评测追踪 · 单元阶段考评 · 薄弱短板攻坚 · 进退步趋势研判
              </p>
            </div>

            <div className="text-right text-xs text-slate-500">
              <div>报告生成日期: {new Date().toISOString().split('T')[0]}</div>
              <div className="font-semibold text-slate-700">档案编号: {student.studentNo || student.id}</div>
            </div>
          </div>

          {/* Student Profile Card */}
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <span className="text-slate-400">学员姓名</span>
              <div className="text-base font-bold text-slate-900 mt-0.5 flex items-center">
                {student.name}
                <span className="ml-2 text-xs font-normal text-slate-500">
                  ({student.gender === 'female' ? '女' : '男'})
                </span>
              </div>
            </div>

            <div>
              <span className="text-slate-400">在读级别 / 班级</span>
              <div className="font-semibold text-indigo-700 mt-0.5">
                <span className="px-2 py-0.5 bg-indigo-100 rounded text-xs mr-1 font-bold">
                  {student.currentLevel}
                </span>
                {latestRecord?.className || '已入班'}
              </div>
            </div>

            <div>
              <span className="text-slate-400">执教老师</span>
              <div className="font-medium text-slate-800 mt-0.5">
                {latestRecord?.teacherName || '任课教学组'}
              </div>
            </div>

            <div>
              <span className="text-slate-400">家长联系</span>
              <div className="font-medium text-slate-800 mt-0.5">
                {student.parentContact || student.phone || '已备案'}
              </div>
            </div>
          </div>

          {/* Academic KPIs Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="bg-indigo-50/60 border border-indigo-100 rounded-xl p-3.5">
              <div className="text-xs text-indigo-600 font-medium">历史测评均分</div>
              <div className="text-2xl font-black text-indigo-900 mt-1">{avgScore} <span className="text-xs font-normal">分</span></div>
              <div className="text-[11px] text-indigo-500 mt-0.5">累计 {records.length} 次测验</div>
            </div>

            <div className="bg-emerald-50/60 border border-emerald-100 rounded-xl p-3.5">
              <div className="text-xs text-emerald-600 font-medium">最高历史得分</div>
              <div className="text-2xl font-black text-emerald-900 mt-1">{maxScore} <span className="text-xs font-normal">分</span></div>
              <div className="text-[11px] text-emerald-600 mt-0.5">最低 {minScore} 分</div>
            </div>

            <div className="bg-amber-50/60 border border-amber-100 rounded-xl p-3.5">
              <div className="text-xs text-amber-600 font-medium">最新单元得分</div>
              <div className="text-2xl font-black text-amber-900 mt-1">
                {latestRecord?.score ?? '-'} <span className="text-xs font-normal">分</span>
              </div>
              <div className="text-[11px] text-amber-700 mt-0.5">{latestRecord?.unit || '-'}</div>
            </div>

            <div className="bg-purple-50/60 border border-purple-100 rounded-xl p-3.5">
              <div className="text-xs text-purple-600 font-medium">近期进退步</div>
              <div className="text-2xl font-black mt-1">
                {scoreDelta !== null ? (
                  scoreDelta > 0 ? (
                    <span className="text-emerald-600">+{scoreDelta} <span className="text-xs font-normal">分 🚀</span></span>
                  ) : scoreDelta < 0 ? (
                    <span className="text-rose-600">{scoreDelta} <span className="text-xs font-normal">分 ⚠️</span></span>
                  ) : (
                    <span className="text-slate-600">0 <span className="text-xs font-normal">分 (持平)</span></span>
                  )
                ) : (
                  <span className="text-slate-400 text-base">首次建档</span>
                )}
              </div>
              <div className="text-[11px] text-purple-600 mt-0.5">对比上一单元</div>
            </div>
          </div>

          {/* Score Curve Chart */}
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-bold text-slate-800 flex items-center">
                <TrendingUp className="w-4 h-4 mr-1.5 text-indigo-600" />
                阶段成绩成长趋势曲线 (BF/E 级别与各单元)
              </h4>
              <span className="text-xs text-slate-400">满分100分参考基准</span>
            </div>

            <div className="h-56 w-full">
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                    <YAxis domain={[40, 100]} tick={{ fontSize: 11, fill: '#64748b' }} />
                    <Tooltip
                      formatter={(val: any) => [`${val} 分`, '得分']}
                      labelFormatter={(label, items) => {
                        const itm = items?.[0]?.payload;
                        return `${itm?.date || ''} - ${itm?.title || label}`;
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="score"
                      stroke="#4f46e5"
                      strokeWidth={3}
                      dot={{ r: 5, fill: '#4f46e5', strokeWidth: 2, stroke: '#fff' }}
                      activeDot={{ r: 7 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                  暂无足够测评数据生成趋势图
                </div>
              )}
            </div>
          </div>

          {/* Diagnostic Weak Points Analysis */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Weak points frequency list */}
            <div className="bg-rose-50/40 border border-rose-100 rounded-xl p-4">
              <h4 className="text-xs font-bold text-rose-800 uppercase tracking-wider flex items-center mb-2.5">
                <AlertTriangle className="w-3.5 h-3.5 mr-1.5 text-rose-600" />
                高频失分薄弱点统计 (需重点攻坚)
              </h4>
              {topWeakPoints.length > 0 ? (
                <div className="space-y-2">
                  {topWeakPoints.map(([tag, count]) => (
                    <div key={tag} className="flex items-center justify-between text-xs bg-white p-2 rounded-lg border border-rose-100/60">
                      <span className="font-medium text-slate-800 flex items-center">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mr-2"></span>
                        {tag}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-semibold text-[11px]">
                        累计失分 {count} 次
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-slate-500 py-3 text-center">
                  暂无明显高频失分项，基础综合掌握良好！
                </div>
              )}
            </div>

            {/* Latest Teacher Diagnosis */}
            <div className="bg-indigo-50/40 border border-indigo-100 rounded-xl p-4 flex flex-col justify-between">
              <div>
                <h4 className="text-xs font-bold text-indigo-800 uppercase tracking-wider flex items-center mb-2">
                  <Award className="w-3.5 h-3.5 mr-1.5 text-indigo-600" />
                  任课教师综合学情诊断与指导建议
                </h4>
                <div className="bg-white p-3 rounded-lg border border-indigo-100 text-xs text-slate-700 leading-relaxed min-h-[90px]">
                  {latestRecord?.teacherRemark ||
                    '该学员在课堂表现专注，日常作业完成认真。建议按照知识点查漏补缺，巩固薄弱专项，稳步提升综合成绩。'}
                </div>
              </div>

              {latestRecord?.mistakeDetails && (
                <div className="mt-2 text-xs text-slate-500 bg-amber-50/60 p-2 rounded border border-amber-100">
                  <strong className="text-amber-800">最新失分细节:</strong> {latestRecord.mistakeDetails}
                </div>
              )}
            </div>
          </div>

          {/* Test History Records Table */}
          <div>
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center">
              <Calendar className="w-3.5 h-3.5 mr-1.5 text-indigo-600" />
              历史历次测评明细清单
            </h4>
            <div className="border border-slate-200 rounded-lg overflow-hidden text-xs">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-2 px-3">日期</th>
                    <th className="py-2 px-3">测验单元 / 级别</th>
                    <th className="py-2 px-3 text-center">得分</th>
                    <th className="py-2 px-3">主要失分点</th>
                    <th className="py-2 px-3">教师寄语</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sortedRecords.map(r => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="py-2 px-3 text-slate-500 whitespace-nowrap">{r.examDate}</td>
                      <td className="py-2 px-3 font-medium text-slate-800">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] mr-1 font-bold ${
                            normalizeExamCategory(r.examCategory) === 'public_school'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                          }`}
                        >
                          {getExamCategoryLabel(r.examCategory)}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] mr-1 font-semibold">
                          {r.level}
                        </span>
                        {r.unit}
                      </td>
                      <td className="py-2 px-3 text-center">
                        <span className={`font-bold px-2 py-0.5 rounded ${
                          r.score >= 90 ? 'bg-emerald-100 text-emerald-800' :
                          r.score >= 80 ? 'bg-blue-100 text-blue-800' :
                          r.score >= 60 ? 'bg-amber-100 text-amber-800' :
                          'bg-rose-100 text-rose-800'
                        }`}>
                          {r.score} 分
                        </span>
                      </td>
                      <td className="py-2 px-3 text-slate-600">
                        {r.weakPoints.length > 0 ? r.weakPoints.join('、') : '无明显失分'}
                      </td>
                      <td className="py-2 px-3 text-slate-500 italic max-w-xs truncate">
                        {r.teacherRemark || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Footer Signature line for Parents and Teachers */}
          <div className="pt-6 border-t border-slate-200 grid grid-cols-2 gap-8 text-xs text-slate-500">
            <div>
              <div className="mb-6">执教主讲教师确认签名: ____________________</div>
              <div>机构教务部审核盖章: [ 知行智学教研中心 ]</div>
            </div>
            <div className="text-right">
              <div className="mb-6">家长审阅签名: ____________________</div>
              <div>反馈沟通日期: _____年___月___日</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
