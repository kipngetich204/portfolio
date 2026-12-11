import { Link } from 'react-router-dom'
import { Card, Tag } from '@/components/ui'
import type { Project } from '@/types'

const STATUS_LABEL: Record<Project['status'], string> = {
  completed: 'Completed',
  ongoing: 'Ongoing',
}

const MAX_TAGS = 4

export default function ProjectCard({ project }: { project: Project }) {
  const visibleTags = project.techTags.slice(0, MAX_TAGS)
  const hiddenCount = project.techTags.length - visibleTags.length

  return (
    <Link
      to={`/projects/${project.slug}`}
      className="block h-full rounded-lg"
      aria-label={`${project.title}: view project details`}
    >
      <Card interactive className="flex h-full flex-col">
        <div className="mb-3 flex items-center justify-between gap-3 text-xs text-muted">
          <span>{project.category}</span>
          <span>{STATUS_LABEL[project.status]}</span>
        </div>

        <h3 className="text-lg font-semibold text-fg">{project.title}</h3>
        <p className="mt-2 flex-1 text-sm text-muted">{project.summary}</p>

        <div className="mt-4 flex flex-wrap gap-2">
          {visibleTags.map((tag) => (
            <Tag key={tag}>{tag}</Tag>
          ))}
          {hiddenCount > 0 && <Tag>+{hiddenCount}</Tag>}
        </div>
      </Card>
    </Link>
  )
}