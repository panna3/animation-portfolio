class Ball{
  constructor(x,y){
    this.x = x;
    this.y = y;
    this.attached = false;
    let index = floor(random(ballColor.length));
    this.color = ballColor[index];
    this.colorIndex = index;
    // falls faster as the level goes up
    this.speed = random(0.9, 1.3) * (1 + (level - 1) * 0.35);
  }
  update(){
    if(this.y > height){
      this.y = 0;
    }
    this.y += this.speed * deltaTime / 16;
  }
  show(){
    noStroke();
    fill(this.color);
    circle(this.x,this.y,50);
    // a little shine so it looks like a scoop of ice cream
    fill(255, 255, 255, 120);
    ellipse(this.x - 9, this.y - 10, 14, 9);
  }
}
