import { supabase } from '../lib/supabase'

export type AppRole = 'student' | 'teacher' | 'administrator'

export interface CourseLesson {
  id: string
  title: string
  summary: string
  estimated_minutes: number
  xp_reward: number
  sort_order: number
  completed: boolean
}

export interface CourseModule {
  id: string
  title: string
  sort_order: number
  lessons: CourseLesson[]
}

export interface StudentCourse {
  id: string
  title: string
  description: string
  difficulty: string
  modules: CourseModule[]
}

export interface LessonDetails {
  id: string
  title: string
  summary: string
  estimated_minutes: number
  xp_reward: number
  content_markdown: string
  algorithm: {
    id: string
    title: string
    pseudocode: string
    time_complexity: string
    space_complexity: string
  } | null
}

interface CourseRecord {
  id: string
  title: string
  description: string
  difficulty: string
  sort_order: number
}

interface ModuleRecord {
  id: string
  course_id: string
  title: string
  sort_order: number
}

interface LessonRecord {
  id: string
  module_id: string
  title: string
  summary: string
  estimated_minutes: number
  xp_reward: number
  sort_order: number
  is_published: boolean
}

interface ProgressRecord {
  lesson_id: string
  status: string
}

export async function fetchStudentCourses(userId: string): Promise<StudentCourse[]> {
  const { data: courseRows, error: coursesError } = await supabase
    .from('courses')
    .select('id, title, description, difficulty, sort_order')
    .eq('is_published', true)
    .eq('slug', 'javascript-foundations')
    .order('sort_order')
    .returns<CourseRecord[]>()
  if (coursesError) throw new Error(`Could not load courses: ${coursesError.message}`)

  if (!courseRows.length) return []

  const { data: moduleRows, error: modulesError } = await supabase
    .from('course_modules')
    .select('id, course_id, title, sort_order')
    .in('course_id', courseRows.map((course) => course.id))
    .order('sort_order')
    .returns<ModuleRecord[]>()
  if (modulesError) throw new Error(`Could not load course modules: ${modulesError.message}`)

  if (!moduleRows.length) {
    return courseRows.map((course) => ({ ...course, modules: [] }))
  }

  const moduleIds = moduleRows.map((module) => module.id)
  const [{ data: lessonRows, error: lessonsError }, { data: progressRows, error: progressError }] =
    await Promise.all([
      supabase
        .from('lessons')
        .select('id, module_id, title, summary, estimated_minutes, xp_reward, sort_order, is_published')
        .in('module_id', moduleIds)
        .eq('is_published', true)
        .order('sort_order')
        .returns<LessonRecord[]>(),
      supabase
        .from('student_progress')
        .select('lesson_id, status')
        .eq('user_id', userId)
        .returns<ProgressRecord[]>(),
    ])
  if (lessonsError) throw new Error(`Could not load lessons: ${lessonsError.message}`)
  if (progressError) throw new Error(`Could not load lesson progress: ${progressError.message}`)

  const completedLessons = new Set(
    progressRows.filter((progress) => progress.status === 'completed').map((progress) => progress.lesson_id)
  )

  return courseRows.map((course) => ({
    ...course,
    modules: moduleRows
      .filter((module) => module.course_id === course.id)
      .map((module) => ({
        ...module,
        lessons: lessonRows
          .filter((lesson) => lesson.module_id === module.id)
          .map((lesson) => ({
            ...lesson,
            completed: completedLessons.has(lesson.id),
          })),
      })),
  }))
}

export async function fetchLessonDetails(lessonId: string): Promise<LessonDetails> {
  const { data: lesson, error: lessonError } = await supabase
    .from('lessons')
    .select('id, title, summary, estimated_minutes, xp_reward')
    .eq('id', lessonId)
    .single()
    .returns<Omit<LessonDetails, 'content_markdown' | 'algorithm'>>()
  if (lessonError) throw new Error(`Could not load lesson: ${lessonError.message}`)

  const [{ data: content, error: contentError }, { data: lessonAlgorithms, error: linkError }] =
    await Promise.all([
      supabase
        .from('lesson_content')
        .select('content_markdown')
        .eq('lesson_id', lessonId)
        .single()
        .returns<{ content_markdown: string }>(),
      supabase
        .from('lesson_algorithms')
        .select('algorithm_id')
        .eq('lesson_id', lessonId)
        .order('sort_order')
        .returns<{ algorithm_id: string }[]>(),
    ])
  if (contentError) throw new Error(`Could not load lesson content: ${contentError.message}`)
  if (linkError) throw new Error(`Could not load lesson algorithms: ${linkError.message}`)

  const binarySearch = lessonAlgorithms.find(({ algorithm_id }) => algorithm_id === 'binary-search')
  if (!binarySearch) return { ...lesson, content_markdown: content.content_markdown, algorithm: null }

  const { data: algorithm, error: algorithmError } = await supabase
    .from('algorithms')
    .select('id, title, pseudocode, time_complexity, space_complexity')
    .eq('id', binarySearch.algorithm_id)
    .single()
    .returns<NonNullable<LessonDetails['algorithm']>>()
  if (algorithmError) throw new Error(`Could not load algorithm details: ${algorithmError.message}`)

  return { ...lesson, content_markdown: content.content_markdown, algorithm }
}
