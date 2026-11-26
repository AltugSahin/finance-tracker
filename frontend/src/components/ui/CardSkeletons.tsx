import { Skeleton } from './Skeleton'

/** Stands in for a grid of cards while they load. */
export function CardSkeletons() {
  return (
    <div className="cards">
      {[0, 1, 2].map((index) => (
        <div key={index} className="card card--static">
          <Skeleton />
        </div>
      ))}
    </div>
  )
}
