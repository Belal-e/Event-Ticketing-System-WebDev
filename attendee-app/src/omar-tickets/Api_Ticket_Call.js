const Mock_Server = "http://localhost:3000"

export async function Load_Tickets(id){
    try{
        const response = await fetch(`${Mock_Server}/UserTicket/${id}`);
        if(response.ok){
            const data = await response.json();
            return data;
        }
    }
    catch(e){
        console.log("Failed to Load Tickets of User");
    }
}

export async function Rating(id,event_name,star_rating){
    try{
        console.log(star_rating);
        const response = await fetch(`${Mock_Server}/UserTicket/${id}/${event_name}`,
            {
                method: "PUT",
                headers:{
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({rating: star_rating})
            }
        );
        if(response.ok){
            const data = await response.json();
            return data;
        }
    }
    catch(e){
        console.log("Failed to Change rating");
    }
}

//update upcoming events to finished
export async function Event_Update(event_name){
    try{
        await fetch(`${Mock_Server}/UserTicket/${event_name}`,
            {method: "PUT",
                headers:{
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({status:"Finished"})
            }
        )
    }
    catch(exception){
        console.log(exception);
    }


}