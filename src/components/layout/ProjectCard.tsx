import { div } from "framer-motion/client";

const data=[{
    project:"DCA",
    link: "hhtps//:links",
    description: "sampling 1"
},
{
    project:"Portfolio",
    link: "hhtps//:links2",
    description: "sampling 2"
},
{
    project:"Football analyzer",
    link: "hhtps//:links3",
    description: "sampling 3"
},
{
    project:"Distributed chat system",
    link: "hhtps//:links4",
    description: "sampling 4"
}
]
export function Card(){
    return (
        <div className="text-black bg-amber-50 min-h-96 m-15 border-accent border-2 border-r-8 px-4 justify-center  rounded-2xl grid-cols-3 gap-1 " >
            {
                data.map( (project) =>(
           <div className=" m-10 rounded-2xl  bg-white border-b-emerald-500 border-2 min-h-60 " >
                <h3>{project.project}</h3>
                <img></img>
                <a>{project.link}</a>
                <p>{project.description}</p>
                
           </div>
                ))
}
        </div>
    )
}